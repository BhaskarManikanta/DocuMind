import { useEffect, useState } from 'react'
import {
  AlertCircle,
  FileText,
  Loader2,
  Search,
  X,
} from 'lucide-react'
import { formatDateTime, formatFileSize } from '../utils/formatters'

export function DocumentInspectorModal({
  document,
  isLoading,
  error,
  highlightedChunkIndex,
  onClose,
}) {
  const [chunkQuery, setChunkQuery] = useState('')

  useEffect(() => {
    if (!document || highlightedChunkIndex === null || highlightedChunkIndex === undefined) {
      return
    }
    const timer = setTimeout(() => {
      const el = window.document.getElementById(
        `inspector-chunk-${highlightedChunkIndex}`
      )
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 80)
    return () => clearTimeout(timer)
  }, [document, highlightedChunkIndex])

  useEffect(() => {
    if (!isLoading && !document && !error) return
    function handleEscape(event) {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [isLoading, document, error, onClose])

  if (!isLoading && !document && !error) {
    return null
  }

  const chunks = document?.chunks || []
  const filteredChunks = chunks.filter((chunk) =>
    chunk.content.toLowerCase().includes(chunkQuery.trim().toLowerCase())
  )

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="inspector-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Document Inspector"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="inspector-header">
          <div className="inspector-title-group">
            <div className="doc-icon">
              <FileText size={17} />
            </div>
            <div>
              <h2>{document?.originalName || 'Document Inspector'}</h2>
              <p>Stored metadata &amp; indexed text chunks</p>
            </div>
          </div>

          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close inspector"
          >
            <X size={18} />
          </button>
        </div>

        <div className="inspector-body">
          {isLoading ? (
            <div className="inspector-state">
              <Loader2 size={22} className="spin accent-icon" />
              <span>Loading document and chunks...</span>
            </div>
          ) : error ? (
            <div className="notice notice-error" role="alert">
              <AlertCircle size={16} className="notice-icon" />
              <div className="notice-body">
                <span>{error}</span>
              </div>
            </div>
          ) : document ? (
            <>
              <div className="meta-grid">
                <div className="meta-item">
                  <span>Pages</span>
                  <strong>{document.pageCount ?? '—'}</strong>
                </div>
                <div className="meta-item">
                  <span>Chunks</span>
                  <strong>{chunks.length}</strong>
                </div>
                <div className="meta-item">
                  <span>Size</span>
                  <strong>{formatFileSize(document.fileSize)}</strong>
                </div>
                <div className="meta-item">
                  <span>Uploaded</span>
                  <strong>{formatDateTime(document.uploadedAt)}</strong>
                </div>
              </div>

              <div className="chunks-toolbar">
                <h3>Extracted Chunks ({filteredChunks.length})</h3>
                <div className="search-input-wrap inspector-search">
                  <Search size={14} className="search-icon" />
                  <input
                    type="text"
                    className="search-input"
                    placeholder="Search within chunks..."
                    value={chunkQuery}
                    onChange={(e) => setChunkQuery(e.target.value)}
                  />
                  {chunkQuery && (
                    <button
                      type="button"
                      className="search-clear"
                      onClick={() => setChunkQuery('')}
                      aria-label="Clear chunk search"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>
              </div>

              <div className="chunks-list">
                {filteredChunks.length === 0 ? (
                  <div className="inspector-state">
                    <span>No chunks match your filter.</span>
                  </div>
                ) : (
                  filteredChunks.map((chunk) => {
                    const isFocused = highlightedChunkIndex === chunk.chunkIndex
                    return (
                      <article
                        key={chunk._id || chunk.chunkIndex}
                        id={`inspector-chunk-${chunk.chunkIndex}`}
                        className={`chunk-card ${isFocused ? 'chunk-focused' : ''}`}
                      >
                        <div className="chunk-card-header">
                          <span className="chunk-badge">
                            Chunk #{chunk.chunkIndex + 1}
                          </span>
                          <span className="chunk-page">
                            Page {chunk.pageNumber}
                          </span>
                        </div>
                        <p className="chunk-text">{chunk.content}</p>
                      </article>
                    )
                  })
                )}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  )
}
