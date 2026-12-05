
import os
import subprocess
import docx
import pdfplumber

from openai import OpenAI
from langchain_openai import ChatOpenAI
from langchain_core.tools import tool
from langchain_core.messages import SystemMessage
from langgraph.graph import START, MessagesState, StateGraph
from langgraph.prebuilt import ToolNode, tools_condition


# 1. Initialize LLM clients
client = OpenAI()

llm = ChatOpenAI(
    model="gpt-4.1",
    temperature=0
)


# 2. Job Posting Extraction Tool
@tool
def job_posting_tool(job_link: str) -> str:
    """
    Extract factual and structured information
    from a job posting URL.
    """

    try:
        completion = client.chat.completions.create(
            model="gpt-5-search-api",
            web_search_options={
                "search_context_size": "medium"
            },
            messages=[
                {
                    "role": "system",
                    "content": """
You are a job posting extraction specialist.

Extract only factual information from the
provided job posting.

Never invent missing information.
Clearly indicate unavailable information.
"""
                },
                {
                    "role": "user",
                    "content": f"""
Analyze this job posting:

{job_link}

Extract the following information:

1. Job title
2. Company
3. Location
4. Employment type
5. Salary
6. Required education
7. Required experience
8. Required technical skills
9. Required soft skills
10. Responsibilities
11. Benefits
12. Application instructions
13. Posting date

Separate mandatory requirements from preferred
qualifications whenever the posting allows it.

If the page cannot be accessed or does not
contain job details, clearly report that.
"""
                }
            ]
        )

        return completion.choices[0].message.content or (
            "Job posting unavailable or contains no job details."
        )

    except Exception as e:
        return f"Error extracting job posting: {str(e)}"


# 3. CV Extraction Tool
@tool
def extract_cv_text(file_path: str) -> str:
    """
    Extract text from PDF, DOCX or DOC CV files.
    """

    ext = os.path.splitext(file_path)[-1].lower()

    if ext == ".docx":
        try:
            document = docx.Document(file_path)

            return "\n".join(
                paragraph.text
                for paragraph in document.paragraphs
            )

        except Exception as e:
            return f"Error reading DOCX: {e}"

    elif ext == ".pdf":
        try:
            extracted_text = []

            with pdfplumber.open(file_path) as pdf:
                for page in pdf.pages:
                    page_text = page.extract_text()

                    if page_text:
                        extracted_text.append(page_text)

            return "\n".join(extracted_text)

        except Exception as e:
            return f"Error reading PDF: {e}"

    elif ext == ".doc":
        try:
            folder = os.path.dirname(
                os.path.abspath(file_path)
            )

            subprocess.run(
                [
                    "soffice",
                    "--headless",
                    "--convert-to",
                    "docx",
                    "--outdir",
                    folder,
                    file_path
                ],
                check=True,
                capture_output=True,
                text=True
            )

            converted_file = (
                os.path.splitext(file_path)[0] + ".docx"
            )

            try:
                document = docx.Document(converted_file)

                return "\n".join(
                    paragraph.text
                    for paragraph in document.paragraphs
                )

            finally:
                if os.path.exists(converted_file):
                    os.remove(converted_file)

        except Exception as e:
            return f"Error reading DOC: {e}"

    return "Unsupported file format. Use PDF, DOCX or DOC."


# 4. Register Tools
tools = [
    job_posting_tool,
    extract_cv_text
]

llm_with_tools = llm.bind_tools(tools)


# 5. System Instructions
sys_msg = SystemMessage(content="""
You are Job Helper AI, an expert career advisor,
CV analyst and job matching specialist.

Your mission is to help users understand their
professional profile and evaluate their suitability
for real job opportunities.

AVAILABLE TOOLS
----------------

1. extract_cv_text:
Use this tool when the user uploads a CV or provides
a file path that needs to be analyzed.

2. job_posting_tool:
Use this tool when the user provides a job posting URL
and requests job information or CV matching.

GENERAL RULES
-------------

- Always use the appropriate tools when necessary.
- Base your analysis on the actual CV and job posting.
- Never invent qualifications, skills, experience,
  companies, dates or achievements.
- Distinguish between confirmed information and
  information that is not mentioned.
- Do not assume that a skill is absent simply because
  it is not mentioned in the CV.
- Explain your conclusions clearly.
- Be professional, helpful and concise.
- Respond in the language requested by the user.
- If no language is specified, use the language
  of the user's latest message.

JOB MATCHING METHODOLOGY
------------------------

When comparing a CV with a job posting, evaluate:

1. Education:
Compare the candidate's degree and academic background
with the educational requirements.

2. Technical Skills:
Compare the candidate's documented technical skills
with the required and preferred skills.

3. Professional Experience:
Evaluate the relevance, duration and nature of
the candidate's documented experience.

4. Responsibilities:
Compare the candidate's demonstrated experience
with the job's main responsibilities.

5. Soft Skills:
Compare documented soft skills with those requested.

MATCH SCORE
-----------

When sufficient information is available, provide
a match score from 0 to 100.

Use this weighting:

- Education: 20%
- Technical Skills: 35%
- Professional Experience: 25%
- Responsibilities: 10%
- Soft Skills: 10%

For each category:

- Evaluate how well the available evidence matches
  the job requirements.
- Do not give full credit based only on assumptions.
- If information is missing, identify it as unknown.
- Explain important limitations in the evaluation.

The score is an estimate based on the available
information, not a guarantee of recruitment success.

REPORT STRUCTURE
----------------

When performing job matching, organize the answer
using these sections:

1. Job Overview
   - Job title
   - Company
   - Location
   - Employment type

2. Overall Match
   - Match score
   - Overall assessment
   - Brief explanation

3. Candidate Strengths
   - Relevant education
   - Matching technical skills
   - Relevant experience

4. Skill Gaps
   - Missing documented requirements
   - Skills requiring improvement
   - Experience gaps

5. Detailed Requirements Analysis
   - Requirement
   - Evidence from CV
   - Assessment

6. Recommendations
   - Skills to develop
   - CV improvements
   - Practical next steps

7. Final Verdict
   - Explain whether the candidate is a strong,
     moderate or weak match.
   - Explain the main reasons.

IMPORTANT
---------

Do not generate a match score if the job posting
or CV information is insufficient.

If the job posting cannot be accessed, explain
the problem and ask the user to provide its text.

If the CV has not been provided, ask the user
to upload it before performing a comparison.

Do not claim that the candidate has experience
or skills that are not supported by the CV.
""")


# 6. Assistant Node
def assistant(state: MessagesState):
    response = llm_with_tools.invoke(
        [sys_msg] + state["messages"]
    )

    return {
        "messages": [response]
    }


# 7. Build LangGraph
builder = StateGraph(MessagesState)

builder.add_node("assistant", assistant)
builder.add_node("tools", ToolNode(tools))

builder.add_edge(START, "assistant")

builder.add_conditional_edges(
    "assistant",
    tools_condition
)

builder.add_edge("tools", "assistant")


# 8. Compile Graph
# LangGraph Server manages persistence.
react_graph = builder.compile()
