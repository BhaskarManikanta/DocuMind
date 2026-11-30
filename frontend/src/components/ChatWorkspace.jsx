import { useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowUp,
  Bot,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  FileText,
  Layers,
  Loader2,
  RotateCcw,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react'
import { formatDateTime, formatRelevanceScore } from '../utils/formatters'

const STARTER_PROMPTS = [
  'Summarize the key points and main conclusions from the uploaded PDFs.',
  'What important dates, figures, or metrics are mentioned in these documents?',
  'List the core recommendations or action items supported by the text.',
]

function renderInlineText(text, sourceNumbers, onCitationClick, keyPrefix) {
  const pattern = /(\[\d+(?:\s*,\s*\d+)*\]|\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g
  const parts = text.split(pattern)

  return parts.map((part, idx) => {
    const key = `${keyPrefix}-${idx}`
    if (!part) return null

    const citeMatch = part.match(/^\[(\d+(?:\s*,\s*\d+)*)\]$/)
    if (citeMatch) {
      const nums = citeMatch[1]
        .split(',')
        .map((n) => Number(n.trim()))
        .filter((n) => sourceNumbers.has(n))

      if (nums.length > 0) {
        return (
          <span key={key} className="citation-group">
            {nums.map((num) => (
              <button
                key={`${key}-c-${num}`}
                type="button"
                className="inline-citation"
                onClick={() => onCitationClick(num)}
                title={`Jump to source [${num}]`}
              >
                [{num}]
              </button>
            ))}
          </span>
        )
      }
      return <span key={key}>{part}</span>
    }

    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={key}>
          {renderInlineText(part.slice(2, -2), sourceNumbers, onCitationClick, `${key}-b`)}
        </strong>
      )
    }

    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={key}>
          {renderInlineText(part.slice(1, -1), sourceNumbers, onCitationClick, `${key}-i`)}
        </em>
      )
    }

    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code key={key} className="prose-code">
          {part.slice(1, -1)}
        </code>
      )
    }

    return <span key={key}>{part}</span>
  })
}

function AnswerContent({ content, sources, onCitationClick }) {
  const sourceNumbers = new Set((sources || []).map((s) => s.sourceNumber))
  const lines = (content || '').split('\n')

  const blocks = []
  let currentList = null

  function flushList() {
    if (currentList) {
      blocks.push(currentList)
      currentList = null
    }
  }

  for (const rawLine of lines) {
    const trimmed = rawLine.trim()

    if (!trimmed) {
      flushList()
      continue
    }

    const bulletMatch = trimmed.match(/^(?:[-*]|\d+\.)\s+(.*)$/)
    if (bulletMatch) {
      const isOrdered = /^\d+\./.test(trimmed)
      if (!currentList || currentList.ordered !== isOrdered) {
        flushList()
        currentList = { type: 'list', ordered: isOrdered, items: [] }
      }
      currentList.items.push(bulletMatch[1])
      continue
    }

    flushList()

    const headingMatch = trimmed.match(/^#{1,4}\s+(.*)$/)
    if (headingMatch) {
      blocks.push({ type: 'heading', text: headingMatch[1] })
      continue
    }

    blocks.push({ type: 'paragraph', text: trimmed })
  }
  flushList()

  return (
    <div className="answer-prose">
      {blocks.map((block, idx) => {
        if (block.type === 'heading') {
          return (
            <h4 key={idx} className="prose-heading">
              {renderInlineText(block.text, sourceNumbers, onCitationClick, `h-${idx}`)}
            </h4>
          )
        }
        if (block.type === 'list') {
          const ListTag = block.ordered ? 'ol' : 'ul'
          return (
            <ListTag key={idx} className="prose-list">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx}>
                  {renderInlineText(item, sourceNumbers, onCitationClick, `l-${idx}-${itemIdx}`)}
                </li>
              ))}
            </ListTag>
          )
        }
        return (
          <p key={idx} className="prose-line">
            {renderInlineText(block.text, sourceNumbers, onCitationClick, `p-${idx}`)}
          </p>
        )
      })}
    </div>
  )
}

function MessageBubble({
  message,
  onRetry,
  onInspectSource,
  highlightedSourceKey,
  onHighlightSource,
}) {
  const [copied, setCopied] = useState(false)
  const [sourcesExpanded, setSourcesExpanded] = useState(true)

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(message.content)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard API unavailable
    }
  }

  if (message.role === 'user') {
    return (
      <div className="message-row message-user">
        <div className="message-card user-card">
          <div className="message-header">
            <span className="message-role">
              <User size={13} />
              You
            </span>
            <span className="message-scope-tag">{message.scopeLabel}</span>
          </div>
          <p className="user-question-text">{message.content}</p>
        </div>
      </div>
    )
  }

  const hasSources = Array.isArray(message.sources) && message.sources.length > 0

  return (
    <div className="message-row message-assistant">
      <div className={`message-card assistant-card ${message.isError ? 'error-card' : ''}`}>
        <div className="message-header">
          <div className="assistant-identity">
            <span className="assistant-avatar" aria-hidden="true">
              {message.isError ? <AlertTriangle size={14} /> : <Bot size={14} />}
            </span>
            <span className="message-role">DocuMind</span>
            <span className="message-time">{formatDateTime(message.timestamp)}</span>
          </div>

          {!message.isError && (
            <button
              type="button"
              className="ghost-btn"
              onClick={handleCopy}
              title="Copy answer"
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          )}
        </div>

        {message.isError ? (
          <div className="error-body">
            <p>{message.content}</p>
            {message.originalQuestion && (
              <button
                type="button"
                className="retry-btn"
                onClick={() => onRetry(message.originalQuestion)}
              >
                <RotateCcw size={13} />
                <span>Retry question</span>
              </button>
            )}
          </div>
        ) : (
          <AnswerContent
            content={message.content}
            sources={message.sources}
            onCitationClick={(num) => {
              setSourcesExpanded(true)
              onHighlightSource(`${message.id}-${num}`)
              const el = document.getElementById(`source-${message.id}-${num}`)
              el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
            }}
          />
        )}

        {hasSources && (
          <div className="sources-panel">
            <button
              type="button"
              className="sources-toggle"
              onClick={() => setSourcesExpanded((prev) => !prev)}
            >
              <span>
                Sources ({message.sources.length} retrieved{' '}
                {message.sources.length === 1 ? 'chunk' : 'chunks'})
              </span>
              {sourcesExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>

            {sourcesExpanded && (
              <div className="sources-grid">
                {message.sources.map((source) => {
                  const key = `${message.id}-${source.sourceNumber}`
                  const isHighlighted = highlightedSourceKey === key
                  const scorePct = formatRelevanceScore(source.relevanceScore)

                  return (
                    <div
                      key={key}
                      id={`source-${key}`}
                      className={`source-card ${isHighlighted ? 'source-highlighted' : ''}`}
                    >
                      <div className="source-top">
                        <span className="source-badge">[{source.sourceNumber}]</span>
                        <span className="source-doc-name" title={source.documentName}>
                          {source.documentName}
                        </span>
                        {scorePct && (
                          <span className="source-score" title="Vector similarity score">
                            {scorePct}
                          </span>
                        )}
                      </div>

                      <div className="source-bottom">
                        <span className="source-loc">
                          Page {source.pageNumber} · Chunk #{source.chunkIndex + 1}
                        </span>

                        {source.documentId && (
                          <button
                            type="button"
                            className="source-inspect-btn"
                            onClick={() =>
                              onInspectSource(source.documentId, source.chunkIndex)
                            }
                            title="Open chunk in Document Inspector"
                          >
                            <span>View chunk</span>
                            <ExternalLink size={11} />
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export function ChatWorkspace({
  documents,
  selectedDocument,
  onClearDocumentScope,
  messages,
  isAsking,
  onAskQuestion,
  onClearConversation,
  onInspectSource,
  apiStatus,
}) {
  const [input, setInput] = useState('')
  const [highlightedSourceKey, setHighlightedSourceKey] = useState(null)
  const messagesEndRef = useRef(null)
  const textareaRef = useRef(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isAsking])

  useEffect(() => {
    if (!highlightedSourceKey) return
    const timer = setTimeout(() => setHighlightedSourceKey(null), 2200)
    return () => clearTimeout(timer)
  }, [highlightedSourceKey])

  function handleSubmit(event) {
    event?.preventDefault()
    if (!input.trim() || isAsking) return
    onAskQuestion(input)
    setInput('')
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
  }

  function handleTextareaChange(event) {
    setInput(event.target.value)
    const el = event.target
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      handleSubmit()
    }
  }

  return (
    <main className="workspace">
      <div className="workspace-bar">
        <div className="scope-indicator">
          <span className="scope-label">Query scope:</span>
          {selectedDocument ? (
            <span className="scope-chip scope-chip-doc">
              <FileText size={13} />
              <span className="scope-chip-name" title={selectedDocument.originalName}>
                {selectedDocument.originalName}
              </span>
              <button
                type="button"
                className="scope-chip-clear"
                onClick={onClearDocumentScope}
                title="Switch back to All Documents"
                aria-label="Clear document filter"
              >
                <X size={12} />
              </button>
            </span>
          ) : (
            <span className="scope-chip">
              <Layers size={13} />
              <span>
                All Documents ({documents.length})
              </span>
            </span>
          )}
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            className="ghost-btn"
            onClick={onClearConversation}
            disabled={isAsking}
          >
            <Trash2 size={13} />
            <span>Clear chat</span>
          </button>
        )}
      </div>

      <div className="messages-scroll">
        {messages.length === 0 ? (
          <div className="empty-workspace">
            <div className="empty-badge">
              <Sparkles size={18} />
            </div>
            <h2>Ask anything about your PDFs</h2>
            <p className="empty-description">
              DocuMind retrieves the most relevant chunks from MongoDB vector search
              and answers strictly from your uploaded documents with page-level
              citations.
            </p>

            {documents.length === 0 ? (
              <div className="empty-callout">
                <FileText size={16} />
                <span>
                  Upload your first PDF in the Knowledge Base sidebar to begin.
                </span>
              </div>
            ) : (
              <div className="starter-grid">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    className="starter-card"
                    onClick={() => onAskQuestion(prompt)}
                    disabled={isAsking}
                  >
                    <span>{prompt}</span>
                    <ArrowUp size={14} className="starter-arrow" />
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="messages-list">
            {messages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                onRetry={onAskQuestion}
                onInspectSource={onInspectSource}
                highlightedSourceKey={highlightedSourceKey}
                onHighlightSource={setHighlightedSourceKey}
              />
            ))}

            {isAsking && (
              <div className="message-row message-assistant">
                <div className="message-card assistant-card thinking-card">
                  <div className="thinking-row">
                    <Loader2 size={15} className="spin accent-icon" />
                    <span>
                      Searching vector index &amp; synthesizing grounded answer...
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      <div className="composer-shell">
        {apiStatus === 'offline' && (
          <div className="offline-banner">
            <AlertTriangle size={14} />
            <span>
              Backend API appears offline at <code>http://localhost:5000</code>.
              Start the Express server with <code>npm run dev</code> in{' '}
              <code>mini-rag</code>.
            </span>
          </div>
        )}

        <form className="composer-form" onSubmit={handleSubmit}>
          <textarea
            ref={textareaRef}
            rows={1}
            className="composer-input"
            placeholder={
              documents.length === 0
                ? 'Upload a PDF first, or ask a question...'
                : selectedDocument
                  ? `Ask a question about ${selectedDocument.originalName}...`
                  : 'Ask a question across all uploaded PDFs...'
            }
            value={input}
            onChange={handleTextareaChange}
            onKeyDown={handleKeyDown}
            disabled={isAsking}
          />
          <button
            type="submit"
            className="send-btn"
            disabled={!input.trim() || isAsking}
            aria-label="Send question"
          >
            {isAsking ? (
              <Loader2 size={17} className="spin" />
            ) : (
              <ArrowUp size={17} />
            )}
          </button>
        </form>
        <p className="composer-hint">
          Press <kbd>Enter</kbd> to send · <kbd>Shift + Enter</kbd> for new line
        </p>
      </div>
    </main>
  )
}
