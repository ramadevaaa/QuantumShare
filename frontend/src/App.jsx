import React, { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import './App.css';

// Lazy load pages for bundle splitting and low-spec device optimization
const LandingPage = lazy(() => import('./pages/LandingPage'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const VerifyOTP = lazy(() => import('./pages/VerifyOTP'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const QuickTool = lazy(() => import('./pages/QuickTool'));

// Modern, lightweight page loader spinner
const PageLoader = () => (
  <div style={{
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100vh',
    backgroundColor: '#0d0e12',
    color: '#8c8f9c'
  }}>
    <div className="animate-spin" style={{
      width: '32px',
      height: '32px',
      border: '3px solid rgba(16, 185, 129, 0.1)',
      borderTopColor: '#10b981',
      borderRadius: '50%',
      marginBottom: '1rem'
    }} />
    <span style={{ fontSize: '0.9rem' }}>Memuat Halaman...</span>
  </div>
);

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/verify" element={<VerifyOTP />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/tool" element={<QuickTool />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </Router>
    </AuthProvider>
  );
}
