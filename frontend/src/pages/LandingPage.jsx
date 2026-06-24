import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ShieldCheck, Lock, UploadCloud, Download, CheckCircle2, FileText, ArrowRight, ExternalLink } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  const { user, loading } = useAuth();

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', backgroundColor: '#f6f7f9' }}><p>Loading...</p></div>;
  if (user) return <Navigate to="/dashboard" replace />;

  return (
    <div className="light-theme-container">
      {/* Navbar */}
      <nav className="landing-nav">
        <div className="brand-logo-container">
          <div className="brand-logo-symbol"></div>
          <span>QuantumShare</span>
        </div>
        <div className="nav-links-center">
          <a href="#features">Fitur</a>
          <a href="#security">Keamanan</a>
          <a href="#tech">Teknologi</a>
          <a href="#open-source">Open Source</a>
        </div>
        <div className="nav-actions-right">
          <Link to="/login" className="login-link">Log in</Link>
          <Link to="/register" className="nav-pill-btn">
            <ShieldCheck size={16} color="#10b981" />
            <span>Mulai Sekarang</span>
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <header className="hero-section">
        <h1 className="hero-heading">
          The Post Quantum Encrypted<br />
          Local Storage to <span className="teal-text">Withstand All</span><br />
          <span className="green-text">Threats</span>
        </h1>
        <p className="hero-subtext">
          Your files are encrypted on your device using client-side, quantum-resistant encryption <strong>(ML-KEM + AES-256)</strong> so even future quantum computers can't break it. Unlike other cloud storage platforms, your data stays private forever and inaccessible to anyone — including us.
        </p>

        <div>
          <Link to="/register" className="hero-cta-btn">
            <span>Start Securing Your Files Now</span>
            <ArrowRight size={18} />
          </Link>
        </div>

        <div className="hero-bullets-row">
          <div className="hero-bullet-item">
            <CheckCircle2 size={16} />
            <span>Open source</span>
          </div>
          <div className="hero-bullet-item">
            <CheckCircle2 size={16} />
            <span>Quantum resistant encryption</span>
          </div>
          <div className="hero-bullet-item">
            <CheckCircle2 size={16} />
            <span>Unlimited local storage</span>
          </div>
        </div>

        <a href="https://csrc.nist.gov/pubs/fips/203/ipd" target="_blank" rel="noopener noreferrer" className="hero-bullet-link">
          read white paper here ↗
        </a>

        {/* Dashboard visual mockup */}
        <div style={{
          maxWidth: '850px',
          margin: '2rem auto 0',
          background: '#0d0e12',
          borderRadius: '12px',
          border: '1px solid #23252d',
          boxShadow: '0 20px 40px rgba(0,0,0,0.15)',
          overflow: 'hidden',
          padding: '0.75rem 0 0'
        }}>
          {/* Mockup header */}
          <div style={{ display: 'flex', gap: '6px', padding: '0 1rem 0.75rem', borderBottom: '1px solid #1c1d25' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#ef4444' }}></span>
            <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#fbbf24' }}></span>
            <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#34d399' }}></span>
          </div>
          {/* Mockup layout */}
          <div style={{ display: 'flex', height: '300px', textAlign: 'left', background: '#15161b' }}>
            {/* Sidebar mockup */}
            <div style={{ width: '180px', background: '#0d0e12', borderRight: '1px solid #23252d', padding: '1rem' }}>
              <div style={{ height: '12px', width: '90px', background: '#23252d', borderRadius: '4px', marginBottom: '1.5rem' }}></div>
              <div style={{ height: '8px', width: '60px', background: '#10b981', opacity: 0.7, borderRadius: '4px', marginBottom: '0.75rem' }}></div>
              <div style={{ height: '8px', width: '70px', background: '#23252d', borderRadius: '4px', marginBottom: '0.75rem' }}></div>
              <div style={{ height: '8px', width: '65px', background: '#23252d', borderRadius: '4px', marginBottom: '0.75rem' }}></div>
            </div>
            {/* Content mockup */}
            <div style={{ flex: 1, padding: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                <div style={{ height: '14px', width: '120px', background: '#23252d', borderRadius: '4px' }}></div>
                <div style={{ height: '22px', width: '70px', background: '#10b981', borderRadius: '4px' }}></div>
              </div>
              <div style={{ border: '1px solid #23252d', borderRadius: '6px', background: '#181920', padding: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #23252d', paddingBottom: '0.5rem', marginBottom: '0.5rem' }}>
                  <div style={{ height: '8px', width: '40px', background: '#23252d', borderRadius: '2px' }}></div>
                  <div style={{ height: '8px', width: '30px', background: '#23252d', borderRadius: '2px' }}></div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', marginBottom: '0.5rem' }}>
                  <div style={{ height: '8px', width: '100px', background: '#ffffff', opacity: 0.2, borderRadius: '2px' }}></div>
                  <div style={{ height: '8px', width: '25px', background: '#ffffff', opacity: 0.2, borderRadius: '2px' }}></div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <div style={{ height: '8px', width: '80px', background: '#ffffff', opacity: 0.2, borderRadius: '2px' }}></div>
                  <div style={{ height: '8px', width: '25px', background: '#ffffff', opacity: 0.2, borderRadius: '2px' }}></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Features Section */}
      <section id="features" className="features-section">
        <h2 className="features-header-title">
          Everything You Need, <span className="teal-text">Nothing You</span> <span className="green-text">Don't</span>
        </h2>
        <p className="features-header-subtitle">
          Security, storage, and intelligence — built to protect your privacy at every layer.
        </p>

        <div className="features-grid-3">
          {/* Card 1 */}
          <div className="feature-card-premium">
            <div className="feature-card-preview-area">
              <div style={{ width: '80%', padding: '1rem', background: '#0d0e12', borderRadius: '6px', border: '1px solid #23252d', color: '#8c8f9c', fontSize: '0.7rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '0.5rem', color: '#ffffff', fontWeight: 'bold' }}>
                  <ShieldCheck size={14} color="#10b981" />
                  <span>ML-KEM Key Agreement</span>
                </div>
                <p style={{ fontSize: '0.65rem', color: '#6b7280' }}>
                  FIPS 203 Post-Quantum standard selected by NIST for modern cryptographic secure handshakes.
                </p>
              </div>
            </div>
            <span className="feature-pill-badge">ML-KEM + AES-256</span>
            <h3 className="feature-card-title">Post-Quantum Encryption</h3>
            <p className="feature-card-desc">
              Protect your files against future threats with encryption designed to outlast quantum breakthroughs. Stop relying on classical cryptography before it becomes your weakest link.
            </p>
          </div>

          {/* Card 2 */}
          <div className="feature-card-premium">
            <div className="feature-card-preview-area">
              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#ecfdf5', color: '#10b981', display: 'flex', alignItems: 'center', justifycontent: 'center', justifyContent: 'center' }}>
                  <UploadCloud size={20} />
                </div>
                <div style={{ width: '12px', height: '2px', background: '#e5e7eb' }}></div>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#eff6ff', color: '#3b82f6', display: 'flex', alignItems: 'center', justifycontent: 'center', justifyContent: 'center' }}>
                  <Lock size={20} />
                </div>
                <div style={{ width: '12px', height: '2px', background: '#e5e7eb' }}></div>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#fef3c7', color: '#d97706', display: 'flex', alignItems: 'center', justifycontent: 'center', justifyContent: 'center' }}>
                  <Download size={20} />
                </div>
              </div>
            </div>
            <span className="feature-pill-badge">Share • Track • Control</span>
            <h3 className="feature-card-title">Secure Local-first Storage</h3>
            <p className="feature-card-desc">
              Share everything in one place with built-in password protection and expiring links. Track engagement, view and download limits to control exactly who accesses your files.
            </p>
          </div>

          {/* Card 3 */}
          <div className="feature-card-premium">
            <div className="feature-card-preview-area">
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
                <Lock size={36} color="#0f766e" />
                <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 'bold' }}>Zero Server Knowledge</span>
              </div>
            </div>
            <span className="feature-pill-badge">On-device • Zero telemetry</span>
            <h3 className="feature-card-title">Zero-Knowledge Security</h3>
            <p className="feature-card-desc">
              Use powerful client-side encryption that runs locally without exploiting your data or feeding it to server databases. Get the privacy you need without trading away your security.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ backgroundColor: '#f3f4f6', borderTop: '1px solid #e5e7eb', padding: '2rem 5%', textAlign: 'center', fontSize: '0.85rem', color: '#64748b' }}>
        <p>© 2026 QuantumShare. Built for secure file sharing. All encryption runs client-side in the browser.</p>
      </footer>
    </div>
  );
}
