# DocuMind — Mini RAG

A full-stack **Retrieval-Augmented Generation (RAG)** web application for uploading PDF documents, generating Gemini vector embeddings, indexing chunks in **MongoDB Atlas Vector Search**, and asking grounded questions with page- and chunk-level citations.

## Screenshots

### Workspace & Knowledge Base
Upload PDFs (drag-and-drop or file picker), monitor live backend health, and scope queries across **All Documents** or a single PDF.

![DocuMind Workspace Home](docs/screenshots/workspace-home.png)

### Grounded Q&A with Inline Citations & Source Scores
Ask questions and get formatted answers with clickable inline citations (`[1]`, `[2]`, etc.) and retrieved chunk cards showing page numbers and vector similarity scores.

![DocuMind Q&A and Citations](docs/screenshots/rag-qa-citations.png)

### Document Inspector & Chunk Viewer
Click **View chunk** on any citation (or the inspect icon on a document) to open the slide-over Document Inspector, search extracted chunks, and jump straight to the highlighted source chunk.

![DocuMind Document Inspector](docs/screenshots/document-inspector.png)

---

## Features

- **PDF Ingestion Pipeline**: Validates PDFs (up to `5 MB`), extracts page-by-page text via `pdf-parse`, splits content with `RecursiveCharacterTextSplitter` (`chunkSize: 1000`, `chunkOverlap: 200`), and generates document embeddings using Gemini (`RETRIEVAL_DOCUMENT`).
- **MongoDB Atlas Vector Search**: Stores document metadata in `documents` and vector-indexed chunks in `document_chunks`, querying via `$vectorSearch` (index `"default"`, optional `documentId` filter).
- **Grounded Gemini Q&A**: Generates answers strictly from retrieved context using `ChatGoogle` (`gemini-2.5-flash` by default) with inline source citations.
- **Interactive React Workspace**:
  - Live `GET /health` API status badge
  - Drag-and-drop PDF upload with progress & ingestion summary
  - Filterable document library with single-PDF or multi-PDF query scoping
  - Two-step delete confirmation for removing documents and associated chunks
  - Clickable inline citations that highlight source cards or open the exact chunk in the Document Inspector

---

## Tech Stack

- **Backend**: Node.js, Express 5, MongoDB (`mongodb`), Multer, `pdf-parse`, LangChain (`@langchain/core`, `@langchain/textsplitters`, `@langchain/google`, `@langchain/google-genai`)
- **Frontend**: React 19, Vite 8, Lucide React (`lucide-react`), CSS custom properties

---

## Project Structure

```text
mini-rag/
├── docs/
│   └── screenshots/
│       ├── workspace-home.png
│       ├── rag-qa-citations.png
│       └── document-inspector.png
├── frontend/                  # React + Vite frontend
│   ├── src/
│   │   ├── api/client.js
│   │   ├── components/
│   │   │   ├── ChatWorkspace.jsx
│   │   │   ├── DocumentInspectorModal.jsx
│   │   │   ├── DocumentSidebar.jsx
│   │   │   └── Header.jsx
│   │   ├── hooks/useMiniRag.js
│   │   └── utils/formatters.js
│   ├── index.html
│   ├── package.json
│   └── vite.config.js         # Proxies /api and /health to localhost:5000
├── src/                       # Express backend
│   ├── config/
│   │   ├── db.js
│   │   └── env.js
│   ├── middleware/
│   │   ├── error.middleware.js
│   │   └── upload.middleware.js
│   ├── modules/
│   │   ├── documents/         # Upload, PDF extraction, chunking, CRUD
│   │   └── rag/               # Embeddings, vector search, LLM prompt & Q&A
│   ├── app.js
│   └── server.js
└── package.json
```

---

## Getting Started

### Prerequisites

- **Node.js** (v20+ recommended)
- **MongoDB Atlas** cluster with a Vector Search index named `default` on the `mini_rag.document_chunks` collection (`embedding` field, matching `GEMINI_EMBEDDING_DIMENSIONS`, plus `documentId` as a filter field)
- **Google Gemini API key**

### 1. Configure Environment Variables

Create a `.env` file in the root `mini-rag/` directory:

```env
PORT=5000
MONGODB_URI=your_mongodb_atlas_connection_string
GEMINI_API_KEY=your_gemini_api_key
GEMINI_EMBEDDING_MODEL=gemini-embedding-001
GEMINI_EMBEDDING_DIMENSIONS=768
GEMINI_CHAT_MODEL=gemini-2.5-flash
```

*(Optional)* For production or custom frontend deployments where the API is hosted on a different origin, set `VITE_API_BASE_URL` in `frontend/.env`:

```env
VITE_API_BASE_URL=http://localhost:5000
```

### 2. Install & Run the Backend

From `mini-rag/`:

```bash
npm install
npm run dev
```

The API server runs on `http://localhost:5000`.

### 3. Install & Run the Frontend

From `mini-rag/frontend/`:

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. Vite automatically proxies `/api/*` and `/health` requests to `http://localhost:5000`.

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Check backend health status |
| `POST` | `/api/documents/upload` | Upload a PDF (`multipart/form-data` field `file`, max `5 MB`), extract text, chunk, embed, and store |
| `GET` | `/api/documents` | List all uploaded documents |
| `GET` | `/api/documents/:id` | Get a document and its extracted chunks |
| `DELETE` | `/api/documents/:id` | Delete a document, its chunks, and the uploaded PDF file |
| `POST` | `/api/rag/ask` | Ask a question (`{ "question": "...", "documentId": "optional" }`) and receive a cited answer |
