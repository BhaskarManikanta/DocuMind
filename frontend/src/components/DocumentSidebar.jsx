import { useRef, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  FileText,
  Layers,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react'
import { formatDateTime, formatFileSize } from '../utils/formatters'

export function DocumentSidebar({
  isOpen,
  onClose,
  documents,
  isLoading,
  error,
  onRefresh,
  selectedDocumentId,
  onSelectDocument,
  onUpload,
  isUploading,
  uploadError,
  lastUploadResult,
  onDismissUploadNotice,
  deletingId,
  onDeleteDocument,
  onInspectDocument,
}) {
  const fileInputRef = useRef(null)
  const [isDragging, setIsDragging] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [filterText, setFilterText] = useState('')

  const filteredDocuments = documents.filter((doc) =>
    doc.originalName.toLowerCase().includes(filterText.trim().toLowerCase())
  )

  function handleFileSelected(files) {
    if (!files || files.length === 0) return
    onUpload(files[0])
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  function handleDrop(event) {
    event.preventDefault()
    setIsDragging(false)
    if (isUploading) return
    handleFileSelected(event.dataTransfer.files)
  }

  function handleDragOver(event) {
    event.preventDefault()
    if (!isUploading) {
      setIsDragging(true)
    }
  }

  function handleDragLeave(event) {
    event.preventDefault()
    setIsDragging(false)
  }

  return (
    <>
      {isOpen && (
        <div
          className="sidebar-backdrop mobile-only"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar ${isOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-section upload-section">
          <div className="section-heading-row">
            <h2 className="section-heading">Knowledge Base</h2>
            <span className="section-hint">PDF · max 5 MB</span>
          </div>

          <div
            role="button"
            tabIndex={0}
            className={`dropzone ${isDragging ? 'dropzone-active' : ''} ${
              isUploading ? 'dropzone-busy' : ''
            }`}
            onClick={() => !isUploading && fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && !isUploading) {
                e.preventDefault()
                fileInputRef.current?.click()
              }
            }}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              className="sr-only"
              onChange={(e) => handleFileSelected(e.target.files)}
              disabled={isUploading}
            />

            {isUploading ? (
              <div className="dropzone-state">
                <Loader2 size={22} className="spin accent-icon" />
                <p className="dropzone-title">Indexing PDF...</p>
                <p className="dropzone-sub">
                  Extracting text, chunking &amp; creating Gemini embeddings
                </p>
              </div>
            ) : (
              <div className="dropzone-state">
                <div className="dropzone-icon-wrap">
                  <UploadCloud size={20} />
                </div>
                <p className="dropzone-title">
                  Drop a PDF here or <span>browse</span>
                </p>
                <p className="dropzone-sub">
                  Chunked &amp; embedded into MongoDB Atlas
                </p>
              </div>
            )}
          </div>

          {uploadError && (
            <div className="notice notice-error" role="alert">
              <AlertCircle size={15} className="notice-icon" />
              <div className="notice-body">
                <span>{uploadError}</span>
              </div>
              <button
                type="button"
                className="notice-close"
                onClick={onDismissUploadNotice}
                aria-label="Dismiss upload error"
              >
                <X size={14} />
              </button>
            </div>
          )}

          {lastUploadResult && (
            <div className="notice notice-success">
              <CheckCircle2 size={15} className="notice-icon" />
              <div className="notice-body">
                <strong>{lastUploadResult.filename}</strong>
                <span>
                  {lastUploadResult.pageCount} pages · {lastUploadResult.totalChunks}{' '}
                  chunks ({lastUploadResult.embeddingDimensions}d)
                </span>
              </div>
              <button
                type="button"
                className="notice-close"
                onClick={onDismissUploadNotice}
                aria-label="Dismiss upload notice"
              >
                <X size={14} />
              </button>
            </div>
          )}
        </div>

        <div className="sidebar-section docs-section">
          <div className="section-heading-row">
            <h2 className="section-heading">
              Documents ({documents.length})
            </h2>
            <button
              type="button"
              className="ghost-btn"
              onClick={onRefresh}
              disabled={isLoading}
              title="Refresh document list"
            >
              <RefreshCw size={13} className={isLoading ? 'spin' : ''} />
              <span>Refresh</span>
            </button>
          </div>

          {documents.length > 3 && (
            <div className="search-input-wrap">
              <Search size={14} className="search-icon" />
              <input
                type="text"
                className="search-input"
                placeholder="Filter uploaded PDFs..."
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
              />
              {filterText && (
                <button
                  type="button"
                  className="search-clear"
                  onClick={() => setFilterText('')}
                  aria-label="Clear filter"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            className={`scope-all-btn ${selectedDocumentId === null ? 'active' : ''}`}
            onClick={() => {
              onSelectDocument(null)
              onClose()
            }}
          >
            <Layers size={15} />
            <div className="scope-all-text">
              <span>All Documents</span>
              <small>Search across your entire PDF library</small>
            </div>
            <span className="count-badge">{documents.length}</span>
          </button>

          {error && (
            <div className="notice notice-error" role="alert">
              <AlertCircle size={15} className="notice-icon" />
              <div className="notice-body">
                <span>{error}</span>
              </div>
            </div>
          )}

          <div className="doc-list">
            {isLoading && documents.length === 0 ? (
              <div className="doc-list-empty">
                <Loader2 size={18} className="spin" />
                <span>Loading documents...</span>
              </div>
            ) : documents.length === 0 ? (
              <div className="doc-list-empty">
                <FileText size={20} />
                <p>No PDFs indexed yet</p>
                <span>Upload a PDF above to start asking questions.</span>
              </div>
            ) : filteredDocuments.length === 0 ? (
              <div className="doc-list-empty">
                <p>No matching documents</p>
                <span>Try a different search term.</span>
              </div>
            ) : (
              filteredDocuments.map((doc) => {
                const isSelected = selectedDocumentId === doc._id
                const isDeleting = deletingId === doc._id
                const isConfirming = confirmDeleteId === doc._id

                return (
                  <div
                    key={doc._id}
                    className={`doc-card ${isSelected ? 'selected' : ''}`}
                  >
                    <button
                      type="button"
                      className="doc-card-main"
                      onClick={() => {
                        onSelectDocument(isSelected ? null : doc._id)
                        onClose()
                      }}
                    >
                      <div className="doc-icon">
                        <FileText size={16} />
                      </div>
                      <div className="doc-info">
                        <span className="doc-name" title={doc.originalName}>
                          {doc.originalName}
                        </span>
                        <span className="doc-meta">
                          {doc.pageCount ?? '—'}{' '}
                          {doc.pageCount === 1 ? 'page' : 'pages'} ·{' '}
                          {formatFileSize(doc.fileSize)} ·{' '}
                          {formatDateTime(doc.uploadedAt)}
                        </span>
                      </div>
                    </button>

                    <div className="doc-actions">
                      <button
                        type="button"
                        className="doc-action-btn"
                        onClick={() => onInspectDocument(doc._id)}
                        title="Inspect document metadata & chunks"
                        aria-label={`Inspect ${doc.originalName}`}
                      >
                        <Eye size={14} />
                      </button>

                      {isConfirming ? (
                        <div className="delete-confirm-group">
                          <button
                            type="button"
                            className="confirm-delete-btn"
                            disabled={isDeleting}
                            onClick={() => {
                              setConfirmDeleteId(null)
                              onDeleteDocument(doc._id)
                            }}
                          >
                            {isDeleting ? 'Deleting...' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            className="cancel-delete-btn"
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="doc-action-btn danger"
                          disabled={isDeleting}
                          onClick={() => setConfirmDeleteId(doc._id)}
                          title="Delete document and chunks"
                          aria-label={`Delete ${doc.originalName}`}
                        >
                          {isDeleting ? (
                            <Loader2 size={14} className="spin" />
                          ) : (
                            <Trash2 size={14} />
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      </aside>
    </>
  )
}
