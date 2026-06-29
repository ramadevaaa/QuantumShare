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
          <Link to="/tool" className="login-link" style={{ marginRight: '10px', color: '#10b981', fontWeight: '500' }}>Quick Encrypt Tool</Link>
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

        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
          <Link to="/register" className="hero-cta-btn">
            <span>Start Securing Your Files Now</span>
            <ArrowRight size={18} />
          </Link>
          <Link to="/tool" className="hero-cta-btn" style={{ background: 'transparent', border: '1px solid #23252d', color: '#10b981' }}>
            <span>Quick Encrypt (Tanpa Login)</span>
            <ExternalLink size={18} />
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

      {/* ML-KEM Educational Section */}
      <section id="tech" className="features-section" style={{ backgroundColor: '#f6f7f9', borderTop: '1px solid #e5e7eb' }}>
        <h2 className="features-header-title" style={{ textAlign: 'center' }}>
          Bagaimana <span className="teal-text">ML-KEM</span> Bekerja?
        </h2>
        <p className="features-header-subtitle" style={{ maxWidth: '700px', textAlign: 'center', margin: '1rem auto 0 auto' }}>
          ML-KEM (Module-Lattice-Based Key-Encapsulation Mechanism), juga dikenal sebagai Kyber, adalah standar enkripsi pasca-kuantum dari NIST. Inilah cara kerjanya di QuantumShare:
        </p>

        {/* Visualisasi SVG Kustom */}
        <div style={{ display: 'flex', justifyContent: 'center', margin: '3rem auto', maxWidth: '900px', width: '100%', padding: '0 20px' }}>
          <svg viewBox="0 0 800 280" style={{ width: '100%', height: 'auto', filter: 'drop-shadow(0 10px 15px rgba(0,0,0,0.05))', background: '#ffffff', borderRadius: '16px', border: '1px solid #e5e7eb' }}>
            <defs>
              <marker id="arrowGreen" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" fill="#10b981" />
              </marker>
              <marker id="arrowBlue" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" fill="#3b82f6" />
              </marker>
              <linearGradient id="gradSecret" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#10b981" />
                <stop offset="100%" stopColor="#059669" />
              </linearGradient>
            </defs>

            {/* Receiver (Bob) */}
            <rect x="40" y="40" width="160" height="90" rx="8" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
            <text x="120" y="65" textAnchor="middle" fontWeight="bold" fill="#0f172a" fontSize="16">Penerima</text>
            <text x="120" y="85" textAnchor="middle" fill="#64748b" fontSize="12">Membuat Key Pair</text>
            <rect x="60" y="95" width="120" height="20" rx="4" fill="#dbeafe" />
            <text x="120" y="109" textAnchor="middle" fill="#1e40af" fontSize="10" fontWeight="bold">Public Key (PK)</text>

            {/* Arrow PK to Sender */}
            <path d="M 200 85 L 300 85" fill="none" stroke="#3b82f6" strokeWidth="2" markerEnd="url(#arrowBlue)" strokeDasharray="4 4" />
            <text x="250" y="75" textAnchor="middle" fill="#3b82f6" fontSize="11" fontWeight="bold">Minta PK</text>

            {/* Sender (Alice) */}
            <rect x="310" y="40" width="180" height="90" rx="8" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
            <text x="400" y="65" textAnchor="middle" fontWeight="bold" fill="#0f172a" fontSize="16">Pengirim</text>
            <text x="400" y="85" textAnchor="middle" fill="#64748b" fontSize="12">Encapsulate Secret</text>
            <rect x="340" y="95" width="120" height="20" rx="4" fill="#fef3c7" />
            <text x="400" y="109" textAnchor="middle" fill="#b45309" fontSize="10" fontWeight="bold">Ciphertext (CT)</text>

            {/* Arrow CT to Receiver */}
            <path d="M 400 130 L 400 190 L 210 190" fill="none" stroke="#10b981" strokeWidth="2" markerEnd="url(#arrowGreen)" />
            <text x="305" y="180" textAnchor="middle" fill="#10b981" fontSize="11" fontWeight="bold">Kirim Ciphertext & File</text>

            {/* Receiver (Decapsulate) */}
            <rect x="40" y="150" width="160" height="90" rx="8" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
            <text x="120" y="175" textAnchor="middle" fontWeight="bold" fill="#0f172a" fontSize="16">Penerima</text>
            <text x="120" y="195" textAnchor="middle" fill="#64748b" fontSize="12">Decapsulate CT</text>
            <rect x="60" y="205" width="120" height="20" rx="4" fill="#fce7f3" />
            <text x="120" y="219" textAnchor="middle" fill="#be185d" fontSize="10" fontWeight="bold">Private Key (SK)</text>

            {/* Shared Secret Result */}
            <rect x="550" y="100" width="180" height="60" rx="30" fill="url(#gradSecret)" />
            <text x="640" y="128" textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="bold">Shared Secret</text>
            <text x="640" y="145" textAnchor="middle" fill="#a7f3d0" fontSize="11">Kunci Simetris (AES-256)</text>

            {/* Connecting lines to Shared Secret */}
            <path d="M 490 85 L 580 115" fill="none" stroke="#10b981" strokeWidth="2" strokeDasharray="3 3" />
            <path d="M 200 195 L 580 145" fill="none" stroke="#10b981" strokeWidth="2" strokeDasharray="3 3" />
          </svg>
        </div>

        {/* Penjelasan Detail Langkah demi Langkah */}
        <div style={{ maxWidth: '850px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          {/* Langkah 1 */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', background: '#ffffff', padding: '2rem', borderRadius: '16px', border: '1px solid #e5e7eb', boxShadow: '0 10px 25px rgba(0,0,0,0.02)', alignItems: 'center', textAlign: 'center' }}>
            <div style={{ fontSize: '1.75rem', fontWeight: 'bold', color: '#3b82f6', width: '60px', height: '60px', borderRadius: '50%', background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>1</div>
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#0f172a', marginBottom: '0.75rem' }}>Penerima Membuat Kunci (Generate Keys)</h3>
              <p style={{ color: '#475569', lineHeight: '1.7', margin: 0, fontSize: '1.05rem' }}>
                Semuanya dimulai di perangkat si Penerima. Algoritma ML-KEM menghasilkan sepasang kunci pasca-kuantum: <strong>Public Key</strong> (kunci publik yang bebas dibagikan) dan <strong>Private Key</strong> (kunci privat rahasia). Di QuantumShare, pembuatan kunci ini sepenuhnya terjadi secara lokal di memori browser Anda, sehingga *Private Key* tidak akan pernah disentuh oleh server kami.
              </p>
            </div>
          </div>

          {/* Langkah 2 */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', background: '#ffffff', padding: '2rem', borderRadius: '16px', border: '1px solid #e5e7eb', boxShadow: '0 10px 25px rgba(0,0,0,0.02)', alignItems: 'center', textAlign: 'center' }}>
            <div style={{ fontSize: '1.75rem', fontWeight: 'bold', color: '#10b981', width: '60px', height: '60px', borderRadius: '50%', background: '#ecfdf5', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>2</div>
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#0f172a', marginBottom: '0.75rem' }}>Pengirim Mengunci Data (Encapsulation)</h3>
              <p style={{ color: '#475569', lineHeight: '1.7', margin: 0, fontSize: '1.05rem' }}>
                Saat Anda mengunggah file untuk dikirim, sistem kami akan membuat sebuah "Kunci Simetris Sementara" (AES-256) secara instan. Kunci sementara ini lalu dibungkus secara matematis menggunakan <strong>Public Key</strong> milik Penerima. Bungkusan kuantum inilah yang disebut sebagai <strong>Ciphertext</strong>. File utama Anda akan dienkripsi oleh AES, dan hanya Ciphertext + File tersebut yang bergerak menuju server *cloud*.
              </p>
            </div>
          </div>

          {/* Langkah 3 */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', background: '#ffffff', padding: '2rem', borderRadius: '16px', border: '1px solid #e5e7eb', boxShadow: '0 10px 25px rgba(0,0,0,0.02)', alignItems: 'center', textAlign: 'center' }}>
            <div style={{ fontSize: '1.75rem', fontWeight: 'bold', color: '#d97706', width: '60px', height: '60px', borderRadius: '50%', background: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>3</div>
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#0f172a', marginBottom: '0.75rem' }}>Penerima Membuka Kunci (Decapsulation)</h3>
              <p style={{ color: '#475569', lineHeight: '1.7', margin: 0, fontSize: '1.05rem' }}>
                Ketika file sampai di tangan Penerima, mereka cukup menggunakan <strong>Private Key</strong> miliknya untuk membongkar Ciphertext tersebut. Sekalipun ada *hacker* komputer kuantum yang menyadap jalur komunikasi, mereka tidak akan bisa membuka Ciphertext ini. Begitu Ciphertext terbongkar, Penerima akan mendapatkan kembali "Kunci Simetris Sementara" untuk memulihkan file ke bentuk aslinya dengan sempurna.
              </p>
            </div>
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
