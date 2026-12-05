# Job Helper AI

**An AI-powered career assistant for CV analysis, job-posting insights, and CV-to-job matching.**

Job Helper AI is a personal project exploring how Large Language Models (LLMs), tools, and agent workflows can be combined to support job seekers. Users can upload a CV, ask career-related questions, analyze a job posting, and receive an evidence-based assessment of how their profile aligns with a role.

> **Project status:** Under active development. The instructions below describe the current local development setup.

## Features

- **CV analysis:** Upload a CV in PDF or DOCX format and generate a structured report covering the professional summary, education, technical skills, soft skills, work experience, strengths, weaknesses, and recommendations.
- **Job-posting analysis:** Provide a job-posting URL and extract details such as the role, company, location, employment type, salary (when available), required qualifications, skills, responsibilities, benefits, and application instructions.
- **CV-to-job matching:** Compare the uploaded CV with a job posting and assess alignment across education, technical skills, professional experience, responsibilities, and soft skills.
- **Conversational assistant:** Ask career-related questions through a chat interface. The frontend passes a LangGraph `thread_id` between requests to continue the same conversation.
- **Structured reports:** Present CV analysis and job-matching results in dedicated report views.

The matching score is an estimate based on the information available in the CV and job posting. It is not a prediction or guarantee of recruitment success. The agent is instructed not to invent qualifications or experience and to identify missing information.

## Architecture

The application is organized into three main parts: a React frontend, a FastAPI backend, and a LangGraph agent.

```mermaid
flowchart TD
    A[User] --> B[React + Vite Frontend]
    B -->|HTTP requests| C[FastAPI Backend]
    C -->|LangGraph SDK| D[LangGraph Server]
    D --> E[Job Helper StateGraph]
    E --> F[LLM: gpt-4.1]
    E --> G[Job Posting Tool]
    E --> H[CV Extraction Tool]
    G --> I[OpenAI web search model]
    H --> J[PDF / DOCX readers]
```

### Agent workflow

The LangGraph agent is built with `MessagesState`, a `StateGraph`, an assistant node, and a `ToolNode`.

1. A user sends a message or requests CV analysis.
2. The assistant model determines whether a tool is needed.
3. LangGraph routes tool calls to the appropriate tool.
4. The tool result is returned to the assistant for a final response.
5. FastAPI returns the result to the React frontend.

### Main components

| Component | Responsibility |
|---|---|
| `frontend/` | React user interface and API requests |
| `backend/main.py` | FastAPI endpoints, request handling, CV upload, and communication with LangGraph |
| `job_helper.py` | LLM initialization, tools, system instructions, and LangGraph workflow |
| `langgraph.json` | LangGraph application and graph configuration |
| `requirements.txt` | Python dependencies |

## Tech Stack

**AI and agent development**
- Python
- LangChain
- LangGraph
- OpenAI API (`gpt-4.1` and `gpt-5-search-api`)
- LangSmith (optional tracing and observability)

**Backend**
- FastAPI
- LangGraph SDK
- Pydantic
- Uvicorn
- `pdfplumber` and `python-docx` for CV text extraction

**Frontend**
- React
- Vite
- Axios

**Development tools**
- Git and GitHub

## Getting Started

### Prerequisites

- Python 3.11 or later
- Node.js 22 or later and npm
- Git
- An OpenAI API key with access to the models configured in `job_helper.py`

### 1. Clone the repository

```bash
git clone https://github.com/menad2003/job-helper-ai.git
cd job-helper-ai
```

### 2. Create and activate a Python environment

On Windows Command Prompt:

```cmd
py -3.11 -m venv .venv
.venv\Scripts\activate
python -m pip install --upgrade pip
```

### 3. Install Python dependencies

```cmd
pip install -r requirements.txt
```

### 4. Configure environment variables

Create a `.env` file in the repository root:

```cmd
notepad .env
```

Add your own key (never commit this file):

```env
OPENAI_API_KEY=your_openai_api_key
```

LangSmith tracing is optional. To enable it, add the appropriate LangSmith environment variables for your account to the same `.env` file.

### 5. Install frontend dependencies

Open a terminal in the repository root and run:

```cmd
cd frontend
npm install
```

### 6. Run the application

The local development setup uses three processes. Keep each one running in a separate terminal.

**Terminal 1 — LangGraph development server**

From the repository root, with the Python environment activated:

```cmd
langgraph dev
```

The backend expects the LangGraph API at `http://127.0.0.1:2024` by default.

**Terminal 2 — FastAPI backend**

From the repository root, with the Python environment activated:

```cmd
uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```

FastAPI is available at `http://127.0.0.1:8000`. Interactive API documentation is available at `http://127.0.0.1:8000/docs`.

**Terminal 3 — React frontend**

From the `frontend/` directory:

```cmd
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/` | Basic API status message |
| `GET` | `/health` | Health check |
| `POST` | `/chat` | Send a message to the agent and continue a conversation using `thread_id` |
| `POST` | `/upload-cv` | Upload and analyze a PDF or DOCX CV |

## Configuration and Development Notes

- The frontend currently uses `http://127.0.0.1:8000` as its FastAPI base URL in `frontend/src/App.jsx`.
- The FastAPI backend uses `LANGGRAPH_API_URL` when provided; otherwise, it connects to `http://127.0.0.1:2024`.
- In the current CV upload flow, FastAPI writes the uploaded file to a temporary local path and sends that path to the LangGraph agent. Therefore, the FastAPI process and LangGraph server must be able to access the same filesystem. A deployment that runs them on separate hosts or isolated filesystems needs a shared file-storage approach or a revised file-transfer flow.
- The upload endpoint currently accepts PDF and DOCX files and enforces a 10 MB limit.
- Keep API keys and other credentials in environment variables. Never commit `.env`, personal CVs, or other private files.

## Learning Goals

This project is part of a practical learning journey in AI Engineering, with a focus on:

- Building tool-using LLM applications.
- Designing agent workflows with LangGraph.
- Connecting AI agents to backend APIs and frontend interfaces.
- Handling structured outputs and multi-step tasks.
- Understanding debugging, tracing, and application architecture.

## Repository

[GitHub — menad2003/job-helper-ai](https://github.com/menad2003/job-helper-ai)
