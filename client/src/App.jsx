import React from 'react'
import { AuthProvider, useAuth } from './context/AuthContext'
import LoginPage from './pages/LoginPage'
import InitPage from './pages/InitPage'
import DashboardPage from './pages/DashboardPage'

function AppContent() {
  const { isAuthenticated, isInitialized, loading } = useAuth();

  if (loading) {
    return (
      <div className="watermark-bg flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-copa-navy border-t-transparent rounded-full animate-spin"></div>
          <p className="text-copa-navy font-semibold text-lg">Loading Port Systems...</p>
        </div>
      </div>
    );
  }

  if (!isInitialized) {
    return <InitPage />;
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  return <DashboardPage />;
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
