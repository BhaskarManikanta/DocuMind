import { useCallback, useEffect, useState } from 'react'
import {
  askRagQuestion,
  checkHealth,
  deleteDocument,
  fetchDocumentById,
  fetchDocuments,
  uploadDocument,
} from '../api/client'

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024

function createMessageId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

export function useMiniRag() {
  const [apiStatus, setApiStatus] = useState('checking')
  const [apiMessage, setApiMessage] = useState('')

  const [documents, setDocuments] = useState([])
  const [isLoadingDocuments, setIsLoadingDocuments] = useState(true)
  const [documentsError, setDocumentsError] = useState(null)

  const [selectedDocumentId, setSelectedDocumentId] = useState(null)

  const [isUploading, setIsUploading] = useState(false)
  const [uploadError, setUploadError] = useState(null)
  const [lastUploadResult, setLastUploadResult] = useState(null)

  const [deletingId, setDeletingId] = useState(null)

  const [messages, setMessages] = useState([])
  const [isAsking, setIsAsking] = useState(false)

  const [inspectedDocument, setInspectedDocument] = useState(null)
  const [isInspecting, setIsInspecting] = useState(false)
  const [inspectError, setInspectError] = useState(null)
  const [highlightedChunkIndex, setHighlightedChunkIndex] = useState(null)

  const refreshHealth = useCallback(async () => {
    try {
      const result = await checkHealth()
      setApiStatus('online')
      setApiMessage(result.message || 'Mini RAG API is running')
      return true
    } catch (error) {
      setApiStatus('offline')
      setApiMessage(error.message || 'Backend unreachable')
      return false
    }
  }, [])

  const loadDocuments = useCallback(async () => {
    setIsLoadingDocuments(true)
    setDocumentsError(null)
    try {
      const docs = await fetchDocuments()
      setDocuments(docs)
      setSelectedDocumentId((currentId) => {
        if (!currentId) return null
        return docs.some((doc) => doc._id === currentId) ? currentId : null
      })
    } catch (error) {
      setDocumentsError(error.message || 'Failed to load documents')
    } finally {
      setIsLoadingDocuments(false)
    }
  }, [])

  useEffect(() => {
    let active = true

    async function initialize() {
      try {
        const healthResult = await checkHealth()
        if (active) {
          setApiStatus('online')
          setApiMessage(healthResult.message || 'Mini RAG API is running')
        }
      } catch (error) {
        if (active) {
          setApiStatus('offline')
          setApiMessage(error.message || 'Backend unreachable')
        }
      }

      try {
        const docs = await fetchDocuments()
        if (active) {
          setDocuments(docs)
          setDocumentsError(null)
        }
      } catch (error) {
        if (active) {
          setDocumentsError(error.message || 'Failed to load documents')
        }
      } finally {
        if (active) {
          setIsLoadingDocuments(false)
        }
      }
    }

    initialize()

    return () => {
      active = false
    }
  }, [])

  const handleUpload = useCallback(
    async (file) => {
      if (!file) return

      setUploadError(null)
      setLastUploadResult(null)

      const isPdfMime = file.type === 'application/pdf'
      const isPdfExt = file.name.toLowerCase().endsWith('.pdf')

      if (!isPdfMime && !isPdfExt) {
        setUploadError('Only PDF files (.pdf) are supported.')
        return
      }

      if (file.size > MAX_FILE_SIZE_BYTES) {
        setUploadError('File exceeds the 5 MB upload limit.')
        return
      }

      setIsUploading(true)
      try {
        const result = await uploadDocument(file)
        setLastUploadResult(result.data || null)
        await loadDocuments()
        setApiStatus('online')
      } catch (error) {
        setUploadError(error.message || 'Failed to upload and process PDF.')
      } finally {
        setIsUploading(false)
      }
    },
    [loadDocuments]
  )

  const dismissUploadNotice = useCallback(() => {
    setUploadError(null)
    setLastUploadResult(null)
  }, [])

  const handleDeleteDocument = useCallback(
    async (documentId) => {
      setDeletingId(documentId)
      setDocumentsError(null)
      try {
        await deleteDocument(documentId)
        setDocuments((prev) => prev.filter((doc) => doc._id !== documentId))
        setSelectedDocumentId((prev) => (prev === documentId ? null : prev))
        setInspectedDocument((prev) =>
          prev && prev._id === documentId ? null : prev
        )
      } catch (error) {
        setDocumentsError(error.message || 'Failed to delete document.')
      } finally {
        setDeletingId(null)
      }
    },
    []
  )

  const handleInspectDocument = useCallback(
    async (documentId, focusChunkIndex = null) => {
      setIsInspecting(true)
      setInspectError(null)
      setHighlightedChunkIndex(focusChunkIndex)
      try {
        const data = await fetchDocumentById(documentId)
        setInspectedDocument(data)
      } catch (error) {
        setInspectError(error.message || 'Failed to inspect document.')
      } finally {
        setIsInspecting(false)
      }
    },
    []
  )

  const closeInspector = useCallback(() => {
    setInspectedDocument(null)
    setInspectError(null)
    setHighlightedChunkIndex(null)
  }, [])

  const handleAskQuestion = useCallback(
    async (rawQuestion) => {
      const question = rawQuestion.trim()
      if (!question || isAsking) return

      const activeDoc = documents.find((doc) => doc._id === selectedDocumentId)
      const scopeLabel = activeDoc ? activeDoc.originalName : 'All Documents'

      const userMessage = {
        id: createMessageId(),
        role: 'user',
        content: question,
        documentId: selectedDocumentId,
        scopeLabel,
        timestamp: new Date().toISOString(),
      }

      setMessages((prev) => [...prev, userMessage])
      setIsAsking(true)

      try {
        const result = await askRagQuestion({
          question,
          documentId: selectedDocumentId,
        })

        const assistantMessage = {
          id: createMessageId(),
          role: 'assistant',
          content: result.answer,
          sources: Array.isArray(result.sources) ? result.sources : [],
          documentId: selectedDocumentId,
          scopeLabel,
          timestamp: new Date().toISOString(),
        }

        setMessages((prev) => [...prev, assistantMessage])
        setApiStatus('online')
      } catch (error) {
        const errorMessage = {
          id: createMessageId(),
          role: 'assistant',
          isError: true,
          content: error.message || 'Failed to get an answer from the RAG API.',
          originalQuestion: question,
          documentId: selectedDocumentId,
          scopeLabel,
          timestamp: new Date().toISOString(),
        }
        setMessages((prev) => [...prev, errorMessage])
      } finally {
        setIsAsking(false)
      }
    },
    [documents, isAsking, selectedDocumentId]
  )

  const clearConversation = useCallback(() => {
    setMessages([])
  }, [])

  return {
    apiStatus,
    apiMessage,
    refreshHealth,
    documents,
    isLoadingDocuments,
    documentsError,
    loadDocuments,
    selectedDocumentId,
    setSelectedDocumentId,
    isUploading,
    uploadError,
    lastUploadResult,
    dismissUploadNotice,
    handleUpload,
    deletingId,
    handleDeleteDocument,
    messages,
    isAsking,
    handleAskQuestion,
    clearConversation,
    inspectedDocument,
    isInspecting,
    inspectError,
    highlightedChunkIndex,
    handleInspectDocument,
    closeInspector,
  }
}
