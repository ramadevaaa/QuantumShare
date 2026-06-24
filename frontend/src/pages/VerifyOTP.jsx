import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, Navigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, ShieldCheck } from 'lucide-react';

export default function VerifyOTP() {
  const [otpCode, setOtpCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState('');
  const [countdown, setCountdown] = useState(0);

  const location = useLocation();
  const navigate = useNavigate();
  const email = location.state?.email;

  // Countdown timer effect
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  if (!email) {
    return <Navigate to="/register" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otpCode })
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || 'Verification failed');

      setSuccess(true);
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    setResending(true);
    setError('');
    setResendMessage('');
    try {
      const res = await fetch('/api/auth/resend-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengirim ulang OTP');
      
      setResendMessage(data.message || 'OTP baru telah dikirim ke email Anda.');
      setOtpCode(''); // Clear old typed OTP code
      setCountdown(60); // Disable button for 60 seconds
    } catch (err) {
      setError(err.message);
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="auth-page-wrapper">
      <div className="auth-card-clean">
        <div className="auth-card-header">
          <div style={{
            width: '40px',
            height: '40px',
            background: 'linear-gradient(135deg, #0ea5e9 0%, #10b981 100%)',
            borderRadius: '8px',
            margin: '0 auto 1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#ffffff'
          }}>
            <ShieldCheck size={20} />
          </div>
          <h2>Verifikasi Email</h2>
          <p>Masukkan 6 digit kode OTP yang kami kirimkan ke email:</p>
          <strong style={{ display: 'block', marginTop: '0.25rem', color: '#111827', fontSize: '0.9rem' }}>{email}</strong>
        </div>

        {error && (
          <div className="dashboard-alert-message error" style={{ margin: '0 0 1.25rem 0' }}>
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {resendMessage && (
          <div className="dashboard-alert-message success" style={{ margin: '0 0 1.25rem 0' }}>
            <CheckCircle2 size={18} />
            <span>{resendMessage}</span>
          </div>
        )}

        {success && (
          <div className="dashboard-alert-message success" style={{ margin: '0 0 1.25rem 0' }}>
            <CheckCircle2 size={18} />
            <span>Verifikasi berhasil! Mengarahkan ke login...</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="auth-input-group" style={{ marginBottom: '1.75rem' }}>
            <input 
              type="text" 
              className="auth-input-field" 
              placeholder="0 0 0 0 0 0" 
              value={otpCode} 
              onChange={(e) => setOtpCode(e.target.value)} 
              required 
              maxLength={6}
              style={{ textAlign: 'center', fontSize: '1.65rem', letterSpacing: '8px', fontWeight: 'bold' }}
              disabled={success}
            />
          </div>
          <button type="submit" className="auth-submit-btn" disabled={loading || success}>
            {loading ? 'Memverifikasi...' : 'Verifikasi Akun'}
          </button>
        </form>

        <div style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.875rem' }}>
          <span style={{ color: '#6b7280' }}>Tidak menerima kode? </span>
          {countdown > 0 ? (
            <span style={{ color: '#9ca3af', fontWeight: '500' }}>Kirim ulang ({countdown}s)</span>
          ) : (
            <button 
              type="button" 
              onClick={handleResendOTP} 
              disabled={resending || success}
              style={{
                background: 'none',
                border: 'none',
                color: '#0ea5e9',
                fontWeight: '600',
                cursor: 'pointer',
                padding: 0,
                textDecoration: 'underline'
              }}
            >
              {resending ? 'Mengirim...' : 'Kirim Ulang'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
