import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import './styles/modern-theme.css';

// Context
import { AuthProvider, useAuthContext } from './context/AuthContext';

// Components (always loaded — small)
import Navigation from './components/Navigation';
import HeroSection from './components/HeroSection';
import StatsSection from './components/StatsSection';
import Footer from './components/Footer';
import PanicButton from './components/PanicButton';

// Pages — lazy loaded so a single page crash never kills the whole app
const Dashboard    = lazy(() => import('./pages/Dashboard'));
const RecordScore  = lazy(() => import('./pages/RecordScore'));
const MapView      = lazy(() => import('./pages/MapView'));
const Settings     = lazy(() => import('./pages/Settings'));
const Analytics    = lazy(() => import('./pages/Analytics'));
const CommunityFeed= lazy(() => import('./pages/CommunityFeed'));
const DisasterMode = lazy(() => import('./pages/DisasterMode'));
const HelpDesk     = lazy(() => import('./pages/HelpDesk'));
const DisasterTrack= lazy(() => import('./pages/DisasterTrack'));
const PlanTrip     = lazy(() => import('./pages/PlanTrip'));
const ChatBot      = lazy(() => import('./pages/ChatBot'));
const LoginPage    = lazy(() => import('./pages/LoginPage'));
const SignupPage   = lazy(() => import('./pages/SignupPage'));
const AdPanel      = lazy(() => import('./pages/AdPanel'));

/* ── Page-level loading fallback ───────────────────────────── */
const PageLoader = () => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', fontSize: '1rem', color: '#6366f1' }}>
    Loading…
  </div>
);

/* ── Error Boundary ────────────────────────────────────────── */
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error('🔴 App crashed:', error.message, info?.componentStack?.split('\n')[1]);
  }
  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: '2rem', fontFamily: 'monospace', background: '#fff' }}>
          <h2 style={{ color: '#e11d48' }}>⚠️ App Error</h2>
          <pre style={{ whiteSpace: 'pre-wrap', color: '#1e293b', background: '#f1f5f9', padding: '1rem', borderRadius: '8px' }}>
            {this.state.error?.message || String(this.state.error)}
            {'\n\n'}
            {this.state.error?.stack}
          </pre>
        </div>
      );
    }
    return this.props.children;
  }
}

// Protected Route Component
const ProtectedRoute = ({ children, isAuthenticated }) => {
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

const AppContent = () => {
  const { isAuthenticated, isLoading } = useAuthContext();

  if (isLoading) {
    return <PageLoader />;
  }

  return (
    <Router>
      <div className="app">
        <Navigation />
        
        <main className="main-content">
          <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* Public Routes */}
            <Route 
              path="/" 
              element={
                isAuthenticated ? (
                  <Navigate to="/dashboard" replace />
                ) : (
                  <>
                    <HeroSection />
                    <StatsSection />
                  </>
                )
              } 
            />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />

            {/* Protected Routes */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute isAuthenticated={isAuthenticated}>
                  <Dashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/record"
              element={
                <ProtectedRoute isAuthenticated={isAuthenticated}>
                  <RecordScore />
                </ProtectedRoute>
              }
            />
            <Route
              path="/map"
              element={
                <ProtectedRoute isAuthenticated={isAuthenticated}>
                  <MapView />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute isAuthenticated={isAuthenticated}>
                  <Settings />
                </ProtectedRoute>
              }
            />
            <Route
              path="/analytics"
              element={
                <ProtectedRoute isAuthenticated={isAuthenticated}>
                  <Analytics />
                </ProtectedRoute>
              }
            />
            <Route
              path="/plan-trip"
              element={
                <ProtectedRoute isAuthenticated={isAuthenticated}>
                  <PlanTrip />
                </ProtectedRoute>
              }
            />
            <Route
              path="/chat"
              element={
                <ProtectedRoute isAuthenticated={isAuthenticated}>
                  <ChatBot />
                </ProtectedRoute>
              }
            />
            <Route
              path="/community"
              element={
                <ProtectedRoute isAuthenticated={isAuthenticated}>
                  <CommunityFeed />
                </ProtectedRoute>
              }
            />
            <Route
              path="/disaster"
              element={
                <ProtectedRoute isAuthenticated={isAuthenticated}>
                  <DisasterMode />
                </ProtectedRoute>
              }
            />
            {/* Public disaster tracking — no auth required */}
            <Route path="/disaster/track/:sessionId" element={<DisasterTrack />} />
            {/* Helpdesk portal — has its own login */}
            <Route path="/helpdesk" element={<HelpDesk />} />
            {/* Developer / Admin panel — always accessible for testing */}
            <Route path="/ad-panel" element={<AdPanel />} />

            {/* Catch all - redirect to home */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </Suspense>
        </main>

        <Footer />
        {isAuthenticated && <PanicButton />}
      </div>
    </Router>
  );
};

const App = () => {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ErrorBoundary>
  );
};

export default App;
