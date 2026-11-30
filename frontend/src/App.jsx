import { useMemo, useState } from 'react'
import './App.css'
import { ChatWorkspace } from './components/ChatWorkspace'
import { DocumentInspectorModal } from './components/DocumentInspectorModal'
import { DocumentSidebar } from './components/DocumentSidebar'
import { Header } from './components/Header'
import { useMiniRag } from './hooks/useMiniRag'

function App() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  const {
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
  } = useMiniRag()

  const selectedDocument = useMemo(
    () => documents.find((doc) => doc._id === selectedDocumentId) || null,
    [documents, selectedDocumentId]
  )

  const totalPages = useMemo(
    () =>
      documents.reduce(
        (sum, doc) => sum + (typeof doc.pageCount === 'number' ? doc.pageCount : 0),
        0
      ),
    [documents]
  )

  return (
    <div className="app-shell">
      <Header
        apiStatus={apiStatus}
        apiMessage={apiMessage}
        onRefreshHealth={refreshHealth}
        documentCount={documents.length}
        totalPages={totalPages}
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
      />

      <div className="app-body">
        <DocumentSidebar
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          documents={documents}
          isLoading={isLoadingDocuments}
          error={documentsError}
          onRefresh={loadDocuments}
          selectedDocumentId={selectedDocumentId}
          onSelectDocument={setSelectedDocumentId}
          onUpload={handleUpload}
          isUploading={isUploading}
          uploadError={uploadError}
          lastUploadResult={lastUploadResult}
          onDismissUploadNotice={dismissUploadNotice}
          deletingId={deletingId}
          onDeleteDocument={handleDeleteDocument}
          onInspectDocument={(docId) => handleInspectDocument(docId, null)}
        />

        <ChatWorkspace
          documents={documents}
          selectedDocument={selectedDocument}
          onClearDocumentScope={() => setSelectedDocumentId(null)}
          messages={messages}
          isAsking={isAsking}
          onAskQuestion={handleAskQuestion}
          onClearConversation={clearConversation}
          onInspectSource={handleInspectDocument}
          apiStatus={apiStatus}
        />
      </div>

      <DocumentInspectorModal
        key={inspectedDocument?._id || 'empty'}
        document={inspectedDocument}
        isLoading={isInspecting}
        error={inspectError}
        highlightedChunkIndex={highlightedChunkIndex}
        onClose={closeInspector}
      />
    </div>
  )
}

export default App
