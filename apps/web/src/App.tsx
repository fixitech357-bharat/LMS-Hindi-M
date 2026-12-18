import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Login, Register, ForgotPassword } from './pages/AuthPages';
import { Landing } from './pages/Landing';
import { DashboardLayout } from './components/DashboardLayout';
import { Dashboards } from './pages/Dashboards';
import { LessonPlayer } from './components/LessonPlayer';
import { PublicMember } from './pages/PublicMember';
import { PublicCertificate } from './pages/PublicCertificate';
import { CaptureProtectionService } from './components/security/CaptureProtectionService';
import { Role } from '@xtutiraiseup/shared';
import logoImg from './assets/logo.jpg';

/* ─────────────────────────────────────────────
   Animated Splash / Loader Screen
───────────────────────────────────────────── */
const SplashScreen: React.FC = () => (
  <div
    style={{
      position: 'fixed',
      inset: 0,
      background: 'linear-gradient(135deg, #fff7ed 0%, #fef3c7 40%, #ecfdf5 100%)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999,
      gap: '20px',
    }}
  >
    {/* Glowing pulsing logo */}
    <div
      style={{
        borderRadius: '50%',
        padding: '6px',
        background: 'linear-gradient(135deg, #f97316, #16a34a)',
        boxShadow: '0 0 40px rgba(249,115,22,0.5), 0 0 80px rgba(249,115,22,0.2)',
        animation: 'splash-pulse 1.5s ease-in-out infinite',
      }}
    >
      <img
        src={logoImg}
        alt="Quick Hindi Learning"
        style={{
          width: '120px',
          height: '120px',
          borderRadius: '50%',
          objectFit: 'cover',
          display: 'block',
          border: '4px solid white',
        }}
      />
    </div>

    {/* Brand text */}
    <div style={{ textAlign: 'center' }}>
      <div
        style={{
          fontSize: '26px',
          fontWeight: '900',
          background: 'linear-gradient(90deg, #ea580c, #f97316, #16a34a)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
          fontFamily: "'Segoe UI', system-ui, sans-serif",
          letterSpacing: '-0.5px',
        }}
      >
        Quick Hindi
      </div>
      <div
        style={{
          fontSize: '11px',
          fontWeight: '700',
          color: '#6b7280',
          letterSpacing: '3px',
          textTransform: 'uppercase',
          marginTop: '2px',
        }}
      >
        Learning Academy
      </div>
    </div>

    {/* Loading dots */}
    <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          style={{
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            background: '#f97316',
            animation: `splash-dot 1.2s ease-in-out ${i * 0.2}s infinite`,
          }}
        />
      ))}
    </div>

    {/* Tagline */}
    <p
      style={{
        fontSize: '12px',
        color: '#9ca3af',
        fontStyle: 'italic',
        marginTop: '4px',
        fontFamily: "'Segoe UI', system-ui, sans-serif",
      }}
    >
      हिंदी सीखो • Learn Hindi • இந்தி கற்றுக்கொள்
    </p>

    {/* Keyframe styles */}
    <style>{`
      @keyframes splash-pulse {
        0%, 100% { transform: scale(1); box-shadow: 0 0 40px rgba(249,115,22,0.5), 0 0 80px rgba(249,115,22,0.2); }
        50% { transform: scale(1.06); box-shadow: 0 0 60px rgba(249,115,22,0.7), 0 0 120px rgba(249,115,22,0.3); }
      }
      @keyframes splash-dot {
        0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
        40% { transform: scale(1.2); opacity: 1; }
      }
    `}</style>
  </div>
);

/* ─────────────────────────────────────────────
   Main App
───────────────────────────────────────────── */
function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [user, setUser] = useState<any | null>(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  });
  const [currentRole, setCurrentRole] = useState<Role>(() => {
    try {
      const savedUser = JSON.parse(localStorage.getItem('user') || '{}');
      return savedUser.role || Role.STUDENT;
    } catch {
      return Role.STUDENT;
    }
  });
  const [activeTab, setActiveTab] = useState('Overview');

  // Show splash for 2.2 seconds on first load
  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 2200);
    return () => clearTimeout(timer);
  }, []);

  const handleLoginSuccess = (newToken: string, newUser: any) => {
    localStorage.setItem('token', newToken);
    localStorage.setItem('user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
    setCurrentRole(newUser.role);
    setActiveTab('Overview');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
    setActiveTab('Overview');
  };

  const handleRoleChange = (role: Role) => {
    setCurrentRole(role);
    setActiveTab('Overview');
  };

  const isLoggedIn = !!token;

  if (showSplash) return <SplashScreen />;

  return (
    <Router basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route 
          path="/" 
          element={
            isLoggedIn ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <Landing onLogin={() => window.location.href = import.meta.env.BASE_URL + 'login'} />
            )
          } 
        />
        
        <Route 
          path="/login" 
          element={
            isLoggedIn ? <Navigate to="/dashboard" replace /> : <Login onLoginSuccess={handleLoginSuccess} />
          } 
        />
        
        <Route 
          path="/register" 
          element={
            isLoggedIn ? <Navigate to="/dashboard" replace /> : <Register onLoginSuccess={handleLoginSuccess} />
          } 
        />

        <Route 
          path="/forgot-password" 
          element={<ForgotPassword />} 
        />

        <Route 
          path="/dashboard" 
          element={
            isLoggedIn ? (
              <CaptureProtectionService user={user}>
                <DashboardLayout 
                  currentRole={currentRole} 
                  onRoleChange={handleRoleChange}
                  onLogout={handleLogout}
                  activeTab={activeTab}
                  onTabChange={setActiveTab}
                >
                  <Dashboards role={currentRole} activeTab={activeTab} onTabChange={setActiveTab} />
                </DashboardLayout>
              </CaptureProtectionService>
            ) : (
              <Navigate to="/login" replace />
            )
          } 
        />

        <Route 
          path="/courses/:courseId/lessons/:lessonId" 
          element={
            isLoggedIn ? (
              <CaptureProtectionService user={user}>
                <DashboardLayout 
                  currentRole={currentRole} 
                  onRoleChange={handleRoleChange}
                  onLogout={handleLogout}
                  activeTab={activeTab}
                  onTabChange={setActiveTab}
                >
                  <LessonPlayer />
                </DashboardLayout>
              </CaptureProtectionService>
            ) : (
              <Navigate to="/login" replace />
            )
          } 

        />

        <Route 
          path="/member/:id" 
          element={<PublicMember />} 
        />
        
        <Route 
          path="/certificate/:id" 
          element={<PublicCertificate />} 
        />

        {/* Fallback redirect */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
