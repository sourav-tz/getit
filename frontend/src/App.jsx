import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';

import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import WorkerProfileSetup from './pages/WorkerProfileSetup';
import SearchWorkers from './pages/SearchWorkers';
import WorkerPublicProfile from './pages/WorkerPublicProfile';
import WorkerDashboard from './pages/WorkerDashboard';
import EmployerDashboard from './pages/EmployerDashboard';
import ChatList from './pages/ChatList';
import ChatRoom from './pages/ChatRoom';
import ReviewForm from './pages/ReviewForm';

function RequireAuth({ children, role }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) {
    return <Navigate to={user.role === 'worker' ? '/dashboard/worker' : '/dashboard/employer'} replace />;
  }
  return children;
}

function RedirectIfAuth({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) {
    return <Navigate to={user.role === 'worker' ? '/dashboard/worker' : '/dashboard/employer'} replace />;
  }
  return children;
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<Landing />} />
      <Route path="/search" element={<SearchWorkers />} />
      <Route path="/worker/:id" element={<WorkerPublicProfile />} />

      {/* Auth */}
      <Route path="/login" element={<RedirectIfAuth><Login /></RedirectIfAuth>} />
      <Route path="/register" element={<RedirectIfAuth><Register /></RedirectIfAuth>} />

      {/* Worker */}
      <Route
        path="/dashboard/worker"
        element={<RequireAuth role="worker"><WorkerDashboard /></RequireAuth>}
      />
      <Route
        path="/profile/setup"
        element={<RequireAuth role="worker"><WorkerProfileSetup /></RequireAuth>}
      />

      {/* Employer */}
      <Route
        path="/dashboard/employer"
        element={<RequireAuth role="employer"><EmployerDashboard /></RequireAuth>}
      />

      {/* Shared: Auth required */}
      <Route path="/chats" element={<RequireAuth><ChatList /></RequireAuth>} />
      <Route path="/chats/:id" element={<RequireAuth><ChatRoom /></RequireAuth>} />
      <Route path="/jobs/:id/review" element={<RequireAuth><ReviewForm /></RequireAuth>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SocketProvider>
          <AppRoutes />
        </SocketProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
