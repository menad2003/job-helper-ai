import { useState } from "react";
import axios from "axios";
import "./App.css";

const API_URL = "http://127.0.0.1:8000";


// 1. Convert the Agent response into a JavaScript object
function parseCVReport(rawResponse) {
  if (typeof rawResponse === "object" && rawResponse !== null) {
    return rawResponse;
  }

  if (typeof rawResponse !== "string") {
    return null;
  }

  let cleanedResponse = rawResponse.trim();

  cleanedResponse = cleanedResponse
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");

  try {
    return JSON.parse(cleanedResponse);
  } catch {
    const firstBrace = cleanedResponse.indexOf("{");
    const lastBrace = cleanedResponse.lastIndexOf("}");

    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(
          cleanedResponse.substring(firstBrace, lastBrace + 1)
        );
      } catch {
        return null;
      }
    }

    return null;
  }
}


// 2. CV Report Component
function CVReport({ report }) {
  const renderList = (items) => {
    if (!Array.isArray(items) || items.length === 0) {
      return <p className="empty-text">No information available.</p>;
    }

    return (
      <ul className="report-list">
        {items.map((item, index) => (
          <li key={index}>
            {typeof item === "string"
              ? item
              : JSON.stringify(item)}
          </li>
        ))}
      </ul>
    );
  };

  return (
    <div className="cv-report">
      <div className="report-header">
        <div>
          <span className="report-label">CAREER DOCUMENT</span>
          <h2>CV Analysis Report</h2>
          <p>Your CV analysis and improvement recommendations.</p>
        </div>

        <div className="report-icon">📄</div>
      </div>

      <section className="report-section summary-section">
        <h3>Professional Summary</h3>
        <p>
          {report.professional_summary || "No summary available."}
        </p>
      </section>

      <section className="report-section">
        <h3>Education</h3>

        {Array.isArray(report.education) &&
        report.education.length > 0 ? (
          report.education.map((item, index) => (
            <div className="report-item" key={index}>
              <strong>{item.degree || "Qualification"}</strong>
              <p>{item.institution || ""}</p>
              <p>{item.period || ""}</p>
              <p>{item.details || ""}</p>
            </div>
          ))
        ) : (
          <p className="empty-text">
            No education information available.
          </p>
        )}
      </section>

      <section className="report-section">
        <h3>Technical Skills</h3>
        {renderList(report.technical_skills)}
      </section>

      <section className="report-section">
        <h3>Soft Skills</h3>
        {renderList(report.soft_skills)}
      </section>

      <section className="report-section">
        <h3>Work Experience</h3>

        {Array.isArray(report.work_experience) &&
        report.work_experience.length > 0 ? (
          report.work_experience.map((item, index) => (
            <div className="report-item" key={index}>
              <strong>{item.position || "Position"}</strong>
              <p>{item.company || ""}</p>
              <p>{item.period || ""}</p>
              <p>{item.description || ""}</p>
            </div>
          ))
        ) : (
          <p className="empty-text">
            No work experience available.
          </p>
        )}
      </section>

      <section className="report-section">
        <h3>Strengths</h3>
        {renderList(report.strengths)}
      </section>

      <section className="report-section">
        <h3>Weaknesses</h3>
        {renderList(report.weaknesses)}
      </section>

      <section className="report-section recommendations-section">
        <h3>Recommendations</h3>
        {renderList(report.recommendations)}
      </section>
    </div>
  );
}


// 3. Job Matching Report Component
function JobMatchReport({ report }) {
  if (!report || typeof report !== "object") {
    return <p className="empty-text">Invalid Job Matching report.</p>;
  }

  const overview = report.job_overview || {};
  const matchScore = report.match_score || {};

  const categories = Array.isArray(matchScore.categories)
    ? matchScore.categories
    : [];

  const skills = Array.isArray(report.skills_analysis)
    ? report.skills_analysis
    : [];

  const strengths = Array.isArray(report.strengths)
    ? report.strengths
    : [];

  const gaps = Array.isArray(report.skill_gaps)
    ? report.skill_gaps
    : [];

  const recommendations = Array.isArray(report.recommendations)
    ? report.recommendations
    : [];

  const education = report.education_and_experience || {};
  const verdict = report.final_verdict || {};

  const getStatusLabel = (status) => {
    const labels = {
      confirmed: "Confirmed",
      partial: "Partial",
      not_documented: "Not Documented",
    };

    return labels[status] || status || "Unknown";
  };

  const renderEmpty = () => (
    <p className="empty-text">No information available.</p>
  );

  return (
    <div className="job-match-report">
      <div className="job-report-header">
        <div>
          <span className="report-label">CAREER DOCUMENT</span>
          <h2>Job Matching Report</h2>
          <p>Analysis of your CV against the job requirements.</p>
        </div>

        <div className="report-icon">🎯</div>
      </div>

      {/* Job Overview */}
      <section className="report-section">
        <h3>Job Overview</h3>

        <div className="job-overview-card">
          <h4>{overview.job_title || "Job title not specified"}</h4>

          <p>
            <strong>Company:</strong>{" "}
            {overview.company || "Not specified"}
          </p>

          <p>
            <strong>Location:</strong>{" "}
            {overview.location || "Not specified"}
          </p>

          <p>
            <strong>Employment Type:</strong>{" "}
            {overview.employment_type || "Not specified"}
          </p>

          {overview.job_description_summary && (
            <p className="job-description">
              {overview.job_description_summary}
            </p>
          )}
        </div>
      </section>

      {/* Overall Compatibility Score */}
      <section className="report-section">
        <h3>Compatibility Score</h3>

        <div className="match-score-card">
          <div className="match-score-circle">
            <span>{matchScore.overall ?? 0}%</span>
            <small>Overall Match</small>
          </div>

          <p>
            {matchScore.assessment || "No assessment available."}
          </p>
        </div>
      </section>

      {/* Category Scores */}
      <section className="report-section">
        <h3>Detailed Score Analysis</h3>

        {categories.length > 0 ? (
          <div className="category-score-list">
            {categories.map((category, index) => {
              const score = Math.min(
                100,
                Math.max(0, Number(category.score) || 0)
              );

              return (
                <div className="category-score-item" key={index}>
                  <div className="category-score-heading">
                    <strong>{category.name}</strong>

                    <span>
                      {score}% ({category.weight}% weight)
                    </span>
                  </div>

                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${score}%` }}
                    />
                  </div>

                  <p>{category.evidence}</p>
                </div>
              );
            })}
          </div>
        ) : (
          renderEmpty()
        )}
      </section>

      {/* Skills Analysis */}
      <section className="report-section">
        <h3>Skills Analysis</h3>

        {skills.length > 0 ? (
          <div className="job-skills-list">
            {skills.map((item, index) => (
              <div className="job-skill-item" key={index}>
                <div className="job-skill-heading">
                  <strong>{item.skill || "Unnamed skill"}</strong>

                  <span className={`skill-status ${item.status || ""}`}>
                    {getStatusLabel(item.status)}
                  </span>
                </div>

                <p>
                  <strong>Importance:</strong>{" "}
                  {item.importance || "Not specified"}
                </p>

                {item.cv_evidence && (
                  <p>
                    <strong>CV Evidence:</strong> {item.cv_evidence}
                  </p>
                )}

                {item.explanation && <p>{item.explanation}</p>}
              </div>
            ))}
          </div>
        ) : (
          renderEmpty()
        )}
      </section>

      {/* Strengths */}
      <section className="report-section">
        <h3>Strengths</h3>

        {strengths.length > 0 ? (
          <div className="job-report-cards">
            {strengths.map((item, index) => (
              <div className="job-report-card" key={index}>
                <h4>{item.title || "Strength"}</h4>
                <p>
                  {item.description ||
                    (typeof item === "string" ? item : "")}
                </p>
              </div>
            ))}
          </div>
        ) : (
          renderEmpty()
        )}
      </section>

      {/* Skill Gaps */}
      <section className="report-section">
        <h3>Missing Skills & Gaps</h3>

        {gaps.length > 0 ? (
          <div className="job-report-cards">
            {gaps.map((item, index) => (
              <div className="job-report-card gap-card" key={index}>
                <h4>{item.skill || "Skill gap"}</h4>

                <p>
                  <strong>Importance:</strong>{" "}
                  {item.importance || "Not specified"}
                </p>

                <p>
                  <strong>Status:</strong>{" "}
                  {getStatusLabel(item.status)}
                </p>

                <p>{item.explanation}</p>

                {item.recommendation && (
                  <p>
                    <strong>Recommendation:</strong>{" "}
                    {item.recommendation}
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : (
          renderEmpty()
        )}

        <p className="job-report-note">
          Not Documented means that the CV does not provide evidence
          of this skill. It does not necessarily mean that you lack it.
        </p>
      </section>

      {/* Education and Experience */}
      <section className="report-section">
        <h3>Education & Experience</h3>

        <div className="job-report-card">
          <h4>Education Assessment</h4>
          <p>
            {education.education_assessment || "Not available."}
          </p>
        </div>

        <div className="job-report-card">
          <h4>Experience Assessment</h4>
          <p>
            {education.experience_assessment || "Not available."}
          </p>
        </div>

        {Array.isArray(education.relevant_experience) &&
          education.relevant_experience.length > 0 && (
            <ul className="report-list">
              {education.relevant_experience.map((item, index) => (
                <li key={index}>
                  {typeof item === "string"
                    ? item
                    : `${item.position || ""} ${item.company || ""} ${
                        item.description || ""
                      }`}
                </li>
              ))}
            </ul>
          )}
      </section>

      {/* Recommendations */}
      <section className="report-section recommendations-section">
        <h3>Recommendations</h3>

        {recommendations.length > 0 ? (
          <div className="job-report-cards">
            {recommendations.map((item, index) => (
              <div className="job-report-card" key={index}>
                <div className="recommendation-heading">
                  <h4>{item.title || "Recommendation"}</h4>

                  <span className={`priority-label ${item.priority || ""}`}>
                    {item.priority || "normal"}
                  </span>
                </div>

                <p>{item.description}</p>
              </div>
            ))}
          </div>
        ) : (
          renderEmpty()
        )}
      </section>

      {/* Final Verdict */}
      <section className="report-section final-verdict-section">
        <h3>Final Recommendation</h3>

        <div className="final-verdict-card">
          <h4>{verdict.decision || "No decision available"}</h4>

          <p>
            {verdict.explanation || "No explanation available."}
          </p>
        </div>
      </section>
    </div>
  );
}


// 4. Message Content Component
function MessageContent({ item }) {
  if (item.type === "cv_report") {
    return <CVReport report={item.content} />;
  }

  if (item.type === "job_result") {
    const report = parseCVReport(item.content);

    if (!report) {
      return (
        <p className="empty-text">
          Unable to display the Job Matching report.
        </p>
      );
    }

    return <JobMatchReport report={report} />;
  }

  return <p>{item.content}</p>;
}
// 5. Main Application
function App() {
  const [activeView, setActiveView] = useState("assistant");

  const [message, setMessage] = useState("");

  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hello! I'm your Job Helper AI. I can help you analyze your CV, find suitable jobs, and improve your applications. How can I help you today?",
    },
  ]);

  const [isLoading, setIsLoading] = useState(false);
  const [threadId, setThreadId] = useState(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [cvReport, setCvReport] = useState(null);

  const [jobUrl, setJobUrl] = useState("");
  const [jobResult, setJobResult] = useState(null);
  const [jobError, setJobError] = useState("");


  // 6. New Conversation
  const handleNewChat = () => {
    if (isLoading) return;

    setThreadId(null);
    setMessage("");
    setSelectedFile(null);

    setCvReport(null);

    setJobUrl("");
    setJobResult(null);
    setJobError("");

    setMessages([
      {
        role: "assistant",
        content:
          "Hello! I'm your Job Helper AI. I can help you analyze your CV, find suitable jobs, and improve your applications. How can I help you today?",
      },
    ]);

    setActiveView("assistant");
  };


  // 7. Select CV File
  const handleFileChange = (e) => {
    const file = e.target.files[0];

    if (!file) return;

    const allowedExtensions = [".pdf", ".docx"];

    const extension = file.name
      .substring(file.name.lastIndexOf("."))
      .toLowerCase();

    if (!allowedExtensions.includes(extension)) {
      alert("Please select a PDF or DOCX file.");
      e.target.value = "";
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      alert("File size must not exceed 10 MB.");
      e.target.value = "";
      return;
    }

    setSelectedFile(file);

    // Allow selecting the same file again
    e.target.value = "";
  };


  // 8. Upload and Analyze CV
  const handleUploadCV = async () => {
    if (!selectedFile || isLoading) return;

    const fileToUpload = selectedFile;

    setIsLoading(true);
    setCvReport(null);

    const formData = new FormData();
    formData.append("file", fileToUpload);

    try {
      const response = await axios.post(
        `${API_URL}/upload-cv`,
        formData,
        {
          params: {
            thread_id: threadId,
          },
        }
      );

      const newThreadId = response.data.thread_id;

      // Backend returns the Agent result in report
      const rawResponse = response.data.report;

      const parsedReport = parseCVReport(rawResponse);

      // Fallback if the Agent does not return valid JSON
      const report = parsedReport || {
        professional_summary:
          typeof rawResponse === "string"
            ? rawResponse
            : "The CV report could not be formatted.",
        education: [],
        technical_skills: [],
        soft_skills: [],
        work_experience: [],
        strengths: [],
        weaknesses: [],
        recommendations: [],
      };

      setThreadId(newThreadId);
      setCvReport(report);
      setSelectedFile(null);

      // Add CV analysis to the shared conversation
      setMessages((previous) => [
        ...previous,
        {
          role: "user",
          content: `I uploaded my CV: ${fileToUpload.name}`,
        },
        {
          role: "assistant",
          type: "cv_report",
          content: report,
        },
      ]);

      setActiveView("cv");

    } catch (error) {
      console.error("CV Upload Error:", error);

      const errorMessage =
        error.response?.data?.detail ||
        "Unable to analyze your CV. Please try again.";

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: `CV Analysis Error: ${errorMessage}`,
        },
      ]);

      alert(errorMessage);

    } finally {
      setIsLoading(false);
    }
  };


  // 9. Send Message to AI Assistant
  const handleSend = async (e) => {
    e.preventDefault();

    const userMessage = message.trim();

    if (!userMessage || isLoading) return;

    setMessages((previous) => [
      ...previous,
      {
        role: "user",
        content: userMessage,
      },
    ]);

    setMessage("");
    setIsLoading(true);

    try {
      const response = await axios.post(
        `${API_URL}/chat`,
        {
          message: userMessage,
          thread_id: threadId,
        }
      );

      setThreadId(response.data.thread_id);

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: response.data.response,
        },
      ]);

    } catch (error) {
      console.error("Chat API Error:", error);

      const errorMessage =
        error.response?.data?.detail ||
        "Sorry, I couldn't connect to the AI Agent.";

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: errorMessage,
        },
      ]);

    } finally {
      setIsLoading(false);
    }
  };
  // 10. Job Matching
  const handleJobMatch = async (e) => {
    e.preventDefault();

    const url = jobUrl.trim();

    if (!url || isLoading) return;

    if (!threadId || !cvReport) {
      setJobError(
        "Please upload and analyze your CV first before matching it with a job."
      );
      return;
    }

    if (!/^https?:\/\/\S+$/i.test(url)) {
      setJobError("Please enter a valid job posting URL.");
      return;
    }

    setJobError("");
    setJobResult(null);
    setIsLoading(true);

    const matchingPrompt = `
You are performing a new task: CV-to-Job Matching.

Your task is to analyze the candidate's CV against the job posting
and return a structured JSON result.

JOB POSTING URL:
${url}

INSTRUCTIONS:

1. Use job_posting_tool to extract the job posting details.
2. Use the candidate's CV information from the previous conversation.
3. Compare the candidate's actual qualifications with the job requirements.
4. Never invent skills, qualifications, experience, companies or achievements.
5. Distinguish between:
   - confirmed: explicitly supported by the CV.
   - partial: partially demonstrated or related experience exists.
   - not_documented: no evidence found in the CV.
6. "not_documented" does NOT mean the candidate does not have the skill.
7. If information is unavailable, use "Not specified".
8. If the job posting cannot be accessed, explain this in the JSON.
9. Write all text values in English.

SCORING METHODOLOGY:

Evaluate these five categories:

- Education: 20%
- Technical Skills: 35%
- Professional Experience: 25%
- Responsibilities: 10%
- Soft Skills: 10%

Each category score must be between 0 and 100.

Calculate the overall score using:

overall =
(Education score * 0.20) +
(Technical Skills score * 0.35) +
(Professional Experience score * 0.25) +
(Responsibilities score * 0.10) +
(Soft Skills score * 0.10)

Round the overall score to the nearest integer.

IMPORTANT:
- Scores must be evidence-based.
- Do not give a high score simply because the candidate has a relevant degree.
- Do not penalize the candidate for information that is simply not documented without explaining the uncertainty.
- Every skill assessment must include evidence from the CV or explain that evidence is unavailable.

REQUIRED JSON STRUCTURE:

{
  "job_overview": {
    "job_title": "",
    "company": "",
    "location": "",
    "employment_type": "",
    "job_description_summary": ""
  },
  "match_score": {
    "overall": 0,
    "assessment": "",
    "categories": [
      {
        "name": "Education",
        "weight": 20,
        "score": 0,
        "evidence": ""
      },
      {
        "name": "Technical Skills",
        "weight": 35,
        "score": 0,
        "evidence": ""
      },
      {
        "name": "Professional Experience",
        "weight": 25,
        "score": 0,
        "evidence": ""
      },
      {
        "name": "Responsibilities",
        "weight": 10,
        "score": 0,
        "evidence": ""
      },
      {
        "name": "Soft Skills",
        "weight": 10,
        "score": 0,
        "evidence": ""
      }
    ]
  },
  "skills_analysis": [
    {
      "skill": "",
      "status": "confirmed",
      "importance": "required",
      "cv_evidence": "",
      "explanation": ""
    }
  ],
  "strengths": [
    {
      "title": "",
      "description": ""
    }
  ],
  "skill_gaps": [
    {
      "skill": "",
      "importance": "required",
      "status": "not_documented",
      "explanation": "",
      "recommendation": ""
    }
  ],
  "education_and_experience": {
    "education_assessment": "",
    "experience_assessment": "",
    "relevant_experience": []
  },
  "recommendations": [
    {
      "title": "",
      "description": "",
      "priority": "high"
    }
  ],
  "final_verdict": {
    "decision": "",
    "explanation": ""
  }
}

FINAL OUTPUT RULES:

- Return ONLY valid JSON.
- Do not use Markdown.
- Do not use Markdown code fences.
- Do not add introductory or concluding text outside the JSON.
- Use double quotes for all JSON keys and string values.
- Use valid JSON arrays and objects.
- Use numbers, not strings, for all scores and weights.
- Do not omit any required key.
- If the job posting cannot be accessed, do not fabricate its details. Explain the problem in the JSON and avoid producing a misleading match score.
`;

    // Add user request to shared conversation
    setMessages((previous) => [
      ...previous,
      {
        role: "user",
        content: `Compare my CV with this job posting: ${url}`,
      },
    ]);

    try {
      const response = await axios.post(
        `${API_URL}/chat`,
        {
          message: matchingPrompt,
          thread_id: threadId,
        }
      );

      const rawResult = response.data.response;

      // Parse and validate the JSON response
      let parsedResult;

      try {
        const cleanedResult = rawResult
          .replace(/^```(?:json)?\s*/i, "")
          .replace(/\s*```$/, "")
          .trim();

        try {
          parsedResult = JSON.parse(cleanedResult);
        } catch {
          // Fallback: extract JSON object from surrounding text
          const jsonMatch = cleanedResult.match(/\{[\s\S]*\}/);

          if (!jsonMatch) {
            throw new Error("No valid JSON object found.");
          }

          parsedResult = JSON.parse(jsonMatch[0]);
        }

        // Basic structure validation
        if (
          !parsedResult.job_overview ||
          !parsedResult.match_score ||
          !Array.isArray(parsedResult.match_score.categories) ||
          !Array.isArray(parsedResult.skills_analysis) ||
          !parsedResult.final_verdict
        ) {
          throw new Error("The returned JSON has an invalid structure.");
        }

      } catch (parseError) {
        console.error("Job Matching JSON Parsing Error:", parseError);

        throw new Error(
          "The AI returned an invalid JSON report. Please try again."
        );
      }

      // Store the parsed JSON object for the formatted report component
      setThreadId(response.data.thread_id);
      setJobResult(parsedResult);

      // Add the structured Job Matching report to the conversation
      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          type: "job_result",
          content: parsedResult,
        },
      ]);

    } catch (error) {
      console.error("Job Matching Error:", error);

      const errorMessage =
        error.response?.data?.detail ||
        error.message ||
        "Unable to analyze this job posting. Please try again.";

      setJobError(errorMessage);

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: `Job Matching Error: ${errorMessage}`,
        },
      ]);

    } finally {
      setIsLoading(false);
    }
  };

    // 11. Page Titles
  const pageTitles = {
    assistant: "AI Assistant",
    cv: "CV Analysis",
    job: "Job Matching",
  };


  // 12. Render Application
  return (
    <div className="app-container">

      {/* Sidebar */}
      <aside className="sidebar">

        <div className="brand">
          <div className="brand-icon">J</div>

          <span>
            Job Helper <strong>AI</strong>
          </span>
        </div>


        <button
          className="new-chat"
          onClick={handleNewChat}
          disabled={isLoading}
        >
          + New conversation
        </button>


        <div className="sidebar-section">

          <p className="section-title">WORKSPACE</p>


          <button
            className={`nav-item ${
              activeView === "assistant" ? "active" : ""
            }`}
            onClick={() => setActiveView("assistant")}
          >
            <span>◈</span>
            AI Assistant
          </button>


          <button
            className={`nav-item ${
              activeView === "cv" ? "active" : ""
            }`}
            onClick={() => setActiveView("cv")}
          >
            <span>▤</span>
            CV Analysis
          </button>


          <button
            className={`nav-item ${
              activeView === "job" ? "active" : ""
            }`}
            onClick={() => setActiveView("job")}
          >
            <span>⌕</span>
            Job Matching
          </button>

        </div>


        <div className="sidebar-bottom">
          <div className="profile">

            <div className="avatar">U</div>

            <div>
              <strong>My Workspace</strong>
              <small>Personal account</small>
            </div>

          </div>
        </div>

      </aside>


      {/* Main Content */}
      <main className="main-content">

        <header className="topbar">

          <div>
            <span className="breadcrumb">Workspace / </span>
            <strong>{pageTitles[activeView]}</strong>
          </div>

          <div className="status">
            <span className="status-dot"></span>
            Agent online
          </div>

        </header>


        <section className="chat-area">


          {/* AI Assistant */}
          {activeView === "assistant" && (
            <>

              <div className="welcome">

                <div className="welcome-icon">✦</div>

                <h1>Your career journey starts here.</h1>

                <p>
                  Your intelligent career assistant is ready to help
                  you take the next step.
                </p>

              </div>


              <div className="messages">

                {messages.map((item, index) => (
                  <div
                    key={index}
                    className={`message ${item.role}`}
                  >

                    <div className="message-avatar">
                      {item.role === "assistant" ? "J" : "U"}
                    </div>


                    <div className="message-content">

                      <strong>
                        {item.role === "assistant"
                          ? "Job Helper AI"
                          : "You"}
                      </strong>

                      <MessageContent item={item} />

                    </div>

                  </div>
                ))}


                {isLoading && (
                  <div className="message assistant">

                    <div className="message-avatar">J</div>

                    <div className="message-content">
                      <strong>Job Helper AI</strong>
                      <p>Analyzing your request... Please wait.</p>
                    </div>

                  </div>
                )}

              </div>


              <div className="chat-bottom">

                {selectedFile && (
                  <div className="selected-file">

                    <span>📄 {selectedFile.name}</span>

                    <button
                      type="button"
                      onClick={() => setSelectedFile(null)}
                      disabled={isLoading}
                      aria-label="Remove selected file"
                    >
                      ×
                    </button>

                  </div>
                )}


                <form
                  className="input-box"
                  onSubmit={handleSend}
                >

                  <label
                    className="upload-button"
                    title="Upload your CV"
                  >

                    <span>↑</span>
                    <span>Upload CV</span>

                    <input
                      type="file"
                      accept=".pdf,.docx"
                      onChange={handleFileChange}
                      disabled={isLoading}
                      hidden
                    />

                  </label>


                  <input
                    type="text"
                    placeholder="Ask anything about your career..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    disabled={isLoading}
                  />


                  {selectedFile ? (

                    <button
                      type="button"
                      onClick={handleUploadCV}
                      disabled={isLoading}
                      title="Upload and analyze CV"
                    >
                      ↑
                    </button>

                  ) : (

                    <button
                      type="submit"
                      disabled={!message.trim() || isLoading}
                      title="Send message"
                    >
                      ↑
                    </button>

                  )}

                </form>


                <p className="disclaimer">
                  Upload your CV in PDF or DOCX format (maximum 10 MB).
                </p>

                <p className="disclaimer">
                  Job Helper AI can make mistakes. Verify important information.
                </p>

              </div>

            </>
          )}



          {/* CV Analysis */}
          {activeView === "cv" && (
            <div className="feature-page">

              <div className="feature-heading">

                <div className="feature-icon">📄</div>

                <div>
                  <span className="feature-eyebrow">CAREER TOOLS</span>

                  <h1>CV Analysis</h1>

                  <p>
                    Upload your CV to evaluate your profile, skills
                    and professional experience.
                  </p>
                </div>

              </div>


              <div className="upload-card">

                <div className="upload-card-icon">↑</div>

                <h2>Upload your CV</h2>

                <p>
                  Select your CV in PDF or DOCX format.
                  Maximum file size: 10 MB.
                </p>


                <label className="file-select-button">
                  Choose a file

                  <input
                    type="file"
                    accept=".pdf,.docx"
                    onChange={handleFileChange}
                    disabled={isLoading}
                    hidden
                  />
                </label>


                {selectedFile && (
                  <div className="selected-file feature-selected-file">

                    <span>📄 {selectedFile.name}</span>

                    <button
                      type="button"
                      onClick={() => setSelectedFile(null)}
                      disabled={isLoading}
                    >
                      ×
                    </button>

                  </div>
                )}


                <button
                  className="primary-action"
                  onClick={handleUploadCV}
                  disabled={!selectedFile || isLoading}
                >
                  {isLoading ? "Analyzing CV..." : "Analyze my CV"}
                </button>

              </div>


              {isLoading && (
                <div className="loading-card">
                  <div className="loading-spinner"></div>
                  <p>Analyzing your CV. Please wait...</p>
                </div>
              )}


              {cvReport && (
                <CVReport report={cvReport} />
              )}

            </div>
          )}



          {/* Job Matching */}
          {activeView === "job" && (
            <div className="feature-page">

              <div className="feature-heading">

                <div className="feature-icon">⌕</div>

                <div>
                  <span className="feature-eyebrow">CAREER TOOLS</span>

                  <h1>Job Matching</h1>

                  <p>
                    Compare your CV with a job posting and discover
                    how well your profile matches the position.
                  </p>
                </div>

              </div>


              <div className="job-card">

                <h2>Analyze a job opportunity</h2>

                <p>
                  Paste the URL of a specific job posting below.
                </p>


                <form onSubmit={handleJobMatch}>

                  <label htmlFor="job-url">
                    Job posting URL
                  </label>


                  <input
                    id="job-url"
                    type="url"
                    placeholder="https://example.com/jobs/..."
                    value={jobUrl}
                    onChange={(e) => setJobUrl(e.target.value)}
                    disabled={isLoading}
                    required
                  />


                  <button
                    className="primary-action"
                    type="submit"
                    disabled={!jobUrl.trim() || isLoading}
                  >
                    {isLoading
                      ? "Analyzing job match..."
                      : "Compare my CV with this job"}
                  </button>

                </form>


                {jobError && (
                  <div className="error-message">
                    {jobError}
                  </div>
                )}


                {!cvReport && (
                  <div className="info-message">

                    <strong>CV required</strong>

                    <p>
                      Please analyze your CV first using the CV Analysis
                      section before starting a job comparison.
                    </p>

                    <button
                      className="secondary-action"
                      onClick={() => setActiveView("cv")}
                    >
                      Go to CV Analysis
                    </button>

                  </div>
                )}

              </div>


              {isLoading && (
                <div className="loading-card">

                  <div className="loading-spinner"></div>

                  <p>
                    Extracting job requirements and comparing your CV...
                  </p>

                </div>
              )}


              {jobResult && (
                <div className="job-result">

                  <div className="job-result-header">
                    <div>
                      <span className="feature-eyebrow">
                        ANALYSIS COMPLETE
                      </span>

                      <h2>Job Matching Report</h2>
                    </div>

                    <span className="result-icon">✓</span>
                  </div>

                  <div className="job-result-content">
                    <JobMatchReport report={jobResult} />
                  </div>

                </div>
              )}

            </div>
          )}

        </section>

      </main>

    </div>
  );
}

export default App;