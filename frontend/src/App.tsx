import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import Layout from './components/Layout'
import LandingPage from './pages/LandingPage'
import AuthPage from './pages/AuthPage'
import DashboardPage from './pages/DashboardPage'
import UploadPage from './pages/UploadPage'
import DocumentViewerPage from './pages/DocumentViewerPage'
import ChatPage from './pages/ChatPage'
import KnowledgeGraphPage from './pages/KnowledgeGraphPage'
import MindMapPage from './pages/MindMapPage'
import AnalyticsPage from './pages/AnalyticsPage'
import ComparePage from './pages/ComparePage'
import SettingsPage from './pages/SettingsPage'
import { useAuthStore } from './store/authStore'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { token } = useAuthStore()
  if (!token) return <Navigate to="/auth" replace />
  return <>{children}</>
}

function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: 'rgba(15,15,26,0.95)',
            border: '1px solid rgba(99,102,241,0.3)',
            color: '#f1f5f9',
            backdropFilter: 'blur(16px)',
            borderRadius: '12px',
            fontSize: '14px',
          },
          success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
          error:   { iconTheme: { primary: '#f43f5e', secondary: '#fff' } },
        }}
      />
      <Routes>
        {/* Public */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/auth" element={<AuthPage />} />

        {/* Protected — wrapped with sidebar layout */}
        <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
          <Route path="/dashboard"        element={<DashboardPage />} />
          <Route path="/upload"           element={<UploadPage />} />
          <Route path="/document/:id"     element={<DocumentViewerPage />} />
          <Route path="/chat/:id"         element={<ChatPage />} />
          <Route path="/graph/:id"        element={<KnowledgeGraphPage />} />
          <Route path="/mindmap/:id"      element={<MindMapPage />} />
          <Route path="/analytics"        element={<AnalyticsPage />} />
          <Route path="/compare"          element={<ComparePage />} />
          <Route path="/settings"         element={<SettingsPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
