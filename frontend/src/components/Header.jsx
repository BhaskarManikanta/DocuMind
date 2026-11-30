import { BookOpen, Menu, RefreshCw, Sparkles, X } from 'lucide-react'

export function Header({
  apiStatus,
  apiMessage,
  onRefreshHealth,
  documentCount,
  totalPages,
  isSidebarOpen,
  onToggleSidebar,
}) {
  const statusLabel =
    apiStatus === 'online'
      ? 'API Online'
      : apiStatus === 'offline'
        ? 'API Offline'
        : 'Checking API'

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="icon-btn mobile-only"
          onClick={onToggleSidebar}
          aria-label={isSidebarOpen ? 'Close document sidebar' : 'Open document sidebar'}
        >
          {isSidebarOpen ? <X size={18} /> : <Menu size={18} />}
        </button>

        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <Sparkles size={17} />
          </div>
          <div>
            <div className="brand-title-row">
              <h1 className="brand-title">DocuMind</h1>
              <span className="brand-tag">Mini RAG</span>
            </div>
            <p className="brand-subtitle">
              MongoDB Vector Search · Gemini Embeddings &amp; Q&amp;A
            </p>
          </div>
        </div>
      </div>

      <div className="topbar-right">
        <div className="stat-pill" title="Indexed PDF documents and total pages">
          <BookOpen size={14} />
          <span>
            {documentCount} {documentCount === 1 ? 'PDF' : 'PDFs'} · {totalPages}{' '}
            {totalPages === 1 ? 'page' : 'pages'}
          </span>
        </div>

        <button
          type="button"
          className={`status-pill status-${apiStatus}`}
          onClick={onRefreshHealth}
          title={`${apiMessage || statusLabel} — click to re-check`}
        >
          <span className="status-dot" />
          <span>{statusLabel}</span>
          <RefreshCw size={12} className="status-refresh-icon" />
        </button>
      </div>
    </header>
  )
}
