
import os
import json
import re
import tempfile

from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from langgraph_sdk import get_client


# 1. Initialize FastAPI
app = FastAPI(
    title="Job Helper API",
    description="API for CV analysis and job matching using LangGraph",
    version="1.0.0"
)


# 2. CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5173",
        "https://job-helper-ai.pages.dev"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# 3. Connect to LangGraph Server
LANGGRAPH_API_URL = os.getenv(
    "LANGGRAPH_API_URL",
    "http://127.0.0.1:2024"
)

client = get_client(url=LANGGRAPH_API_URL)

# 4. Request Model
class ChatRequest(BaseModel):
    message: str
    thread_id: str | None = None


# 5. Thread Management
async def get_or_create_thread(thread_id: str | None):
    if thread_id:
        return thread_id

    thread = await client.threads.create()
    return thread["thread_id"]


# 6. Run AI Agent
async def run_agent(thread_id: str, message: str):
    result = await client.runs.wait(
        thread_id=thread_id,
        assistant_id="job_helper",
        input={
            "messages": [
                {
                    "role": "user",
                    "content": message
                }
            ]
        }
    )

    ai_messages = [
        msg for msg in result["messages"]
        if msg["type"] == "ai"
    ]

    if not ai_messages:
        raise HTTPException(
            status_code=500,
            detail="The AI Agent did not return a response."
        )

    return ai_messages[-1]["content"]


# 7. Parse JSON Response
def parse_json_response(response: str):
    if isinstance(response, dict):
        return response

    if not isinstance(response, str):
        raise HTTPException(
            status_code=500,
            detail="The AI Agent returned an unexpected response format."
        )

    cleaned_response = response.strip()

    # Remove Markdown code fences
    cleaned_response = re.sub(
        r"^```(?:json)?\s*|\s*```$",
        "",
        cleaned_response,
        flags=re.IGNORECASE
    ).strip()

    # Try parsing the complete response
    try:
        return json.loads(cleaned_response)

    except json.JSONDecodeError:
        pass

    # Extract JSON object if additional text exists
    match = re.search(
        r"\{.*\}",
        cleaned_response,
        flags=re.DOTALL
    )

    if match:
        try:
            return json.loads(match.group())

        except json.JSONDecodeError:
            pass

    raise HTTPException(
        status_code=500,
        detail="The AI Agent returned an invalid JSON report. Please try again."
    )


# 8. Home Endpoint
@app.get("/")
async def home():
    return {
        "message": "Welcome to Job Helper API",
        "status": "running"
    }


# 9. Health Check
@app.get("/health")
async def health_check():
    return {
        "status": "healthy"
    }


# 10. Chat Endpoint
@app.post("/chat")
async def chat(request: ChatRequest):
    try:
        thread_id = await get_or_create_thread(request.thread_id)

        response = await run_agent(
            thread_id,
            request.message
        )

        return {
            "thread_id": thread_id,
            "response": response
        }

    except HTTPException:
        raise

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )


# 11. CV Upload Endpoint
@app.post("/upload-cv")
async def upload_cv(
    file: UploadFile = File(...),
    thread_id: str | None = None
):
    temp_file_path = None

    try:
        # Validate file extension
        filename = file.filename or "uploaded_cv"
        extension = os.path.splitext(filename)[1].lower()

        if extension not in [".pdf", ".docx"]:
            raise HTTPException(
                status_code=400,
                detail="Unsupported file format. Please upload PDF or DOCX."
            )

        # Read uploaded file
        file_content = await file.read()

        # Maximum file size: 10 MB
        if len(file_content) > 10 * 1024 * 1024:
            raise HTTPException(
                status_code=413,
                detail="File is too large. Maximum size is 10 MB."
            )

        if not file_content:
            raise HTTPException(
                status_code=400,
                detail="The uploaded file is empty."
            )

        # Save file temporarily
        with tempfile.NamedTemporaryFile(
            delete=False,
            suffix=extension
        ) as temp_file:
            temp_file.write(file_content)
            temp_file_path = temp_file.name

        # Get conversation thread
        current_thread_id = await get_or_create_thread(thread_id)

        # CV Analysis Prompt
        prompt = f"""
The user has uploaded a CV named: {filename}

Use the extract_cv_text tool with this exact file path:
{temp_file_path}

After extracting the CV text, analyze it carefully.

Return ONLY a valid JSON object.
Do not use Markdown code fences.
Do not add any text before or after the JSON.

Use exactly this structure:

{{
    "professional_summary": "",
    "education": [
        {{
            "degree": "",
            "institution": "",
            "period": "",
            "details": ""
        }}
    ],
    "technical_skills": [],
    "soft_skills": [],
    "work_experience": [
        {{
            "position": "",
            "company": "",
            "period": "",
            "description": ""
        }}
    ],
    "strengths": [],
    "weaknesses": [],
    "recommendations": []
}}

Rules:
- Only use information found in the CV.
- Never invent qualifications, skills, dates, companies or experience.
- Use empty arrays when information is unavailable.
- If the professional summary is unavailable, use an empty string.
- Write the report in English.
- Make recommendations practical and specific.
- Keep each section clear and concise.
"""

        # Run Agent
        response = await run_agent(
            current_thread_id,
            prompt
        )

        # Parse Agent JSON response
        report = parse_json_response(response)

        return {
            "thread_id": current_thread_id,
            "filename": filename,
            "report": report
        }

    except HTTPException:
        raise

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )

    finally:
        # Delete temporary file after analysis
        if temp_file_path and os.path.exists(temp_file_path):
            os.remove(temp_file_path)

        await file.close()
