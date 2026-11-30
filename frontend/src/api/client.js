const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')

async function parseJsonResponse(response) {
  let payload = null
  const contentType = response.headers.get('content-type') || ''

  if (contentType.includes('application/json')) {
    payload = await response.json()
  } else {
    const text = await response.text()
    payload = text ? { message: text } : null
  }

  if (!response.ok || (payload && payload.success === false)) {
    const message =
      payload?.message ||
      `Request failed with status ${response.status}`
    const error = new Error(message)
    error.status = response.status
    throw error
  }

  return payload
}

export async function checkHealth() {
  const response = await fetch(`${API_BASE_URL}/health`)
  return parseJsonResponse(response)
}

export async function fetchDocuments() {
  const response = await fetch(`${API_BASE_URL}/api/documents`)
  const result = await parseJsonResponse(response)
  return result.data || []
}

export async function fetchDocumentById(documentId) {
  const response = await fetch(
    `${API_BASE_URL}/api/documents/${encodeURIComponent(documentId)}`
  )
  const result = await parseJsonResponse(response)
  return result.data
}

export async function uploadDocument(file) {
  const formData = new FormData()
  formData.append('file', file)

  const response = await fetch(`${API_BASE_URL}/api/documents/upload`, {
    method: 'POST',
    body: formData,
  })

  return parseJsonResponse(response)
}

export async function deleteDocument(documentId) {
  const response = await fetch(
    `${API_BASE_URL}/api/documents/${encodeURIComponent(documentId)}`,
    {
      method: 'DELETE',
    }
  )

  return parseJsonResponse(response)
}

export async function askRagQuestion({ question, documentId }) {
  const body = { question }
  if (documentId) {
    body.documentId = documentId
  }

  const response = await fetch(`${API_BASE_URL}/api/rag/ask`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })

  return parseJsonResponse(response)
}
