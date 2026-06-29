import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Home, Folder, ShieldCheck, KeyRound, UploadCloud, Download, 
  CheckCircle2, AlertCircle, Info, FileUp, Lock, LogOut, 
  Search, Grid, List, Sun, Moon, Copy, ChevronRight, 
  HelpCircle, Settings, Check, FileCode, FileImage, 
  FileText, FilePlus2, Trash2, Share2, HardDrive, X, ZoomIn, Eye,
  Loader2, Unlock, RotateCw
} from 'lucide-react';
import { 
  generateQuantumKeyPair, formatPrivateKey, parsePrivateKey,
  encryptFileForRecipient, decryptFileFromSender 
} from '../utils/crypto';
import { useAuth } from '../context/AuthContext';
import { savePrivateKey, getPrivateKey } from '../utils/db';

export default function Dashboard() {
  const { user, loading, logout, updateUser } = useAuth();
  const navigate = useNavigate();

  // Navigation tab state
  const [activeTab, setActiveTab] = useState('files'); // 'files' | 'upload' | 'receive' | 'shared' | 'keys'
  const [shares, setShares] = useState([]);
  const [loadingShares, setLoadingShares] = useState(false);
  const [selectedShare, setSelectedShare] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Decryption / Download state in preview drawer
  const [decrypting, setDecrypting] = useState(false);
  const [decryptError, setDecryptError] = useState('');
  const [decryptSuccess, setDecryptSuccess] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  // Sharing form state inside preview drawer
  const [sharing, setSharing] = useState(false);
  const [shareError, setShareError] = useState('');
  const [shareSuccessCode, setShareSuccessCode] = useState('');
  const [sharingRecipient, setSharingRecipient] = useState('');
  const [sharingRecipientPubKey, setSharingRecipientPubKey] = useState(null);
  const [verifyingRecipient, setVerifyingRecipient] = useState(false);
  const [refreshingCode, setRefreshingCode] = useState(false);

  // New tabbed preview states and image zoom states
  const [drawerTab, setDrawerTab] = useState('info'); // 'info' | 'share'
  const [decryptedPreviewUrl, setDecryptedPreviewUrl] = useState(null);
  const [previewingImageFileId, setPreviewingImageFileId] = useState(null);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);

  // Fetch shares from backend
  const fetchShares = async () => {
    if (!user) return;
    setLoadingShares(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/shares', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await res.json();
        if (data.success) {
          setShares(data.shares);
          if (selectedShare) {
            const fresh = data.shares.find(s => s.share_id === selectedShare.share_id);
            if (fresh) setSelectedShare(fresh);
          }
        }
      }
    } catch (err) {
      console.error('Failed to fetch shares:', err);
    } finally {
      setLoadingShares(false);
    }
  };

  useEffect(() => {
    if (user && (activeTab === 'files' || activeTab === 'shared')) {
      fetchShares();
    }
  }, [user, activeTab]);

  // Clear sharing state when selected file changes
  useEffect(() => {
    if (decryptedPreviewUrl) {
      URL.revokeObjectURL(decryptedPreviewUrl);
      setDecryptedPreviewUrl(null);
      setPreviewingImageFileId(null);
    }
    setShareError('');
    setShareSuccessCode('');
    setSharingRecipient('');
    setSharingRecipientPubKey(null);
    setDrawerTab('info');
  }, [selectedShare]);

  // Check login and keys status — only redirect AFTER loading finishes
  useEffect(() => {
    if (loading) return; // Wait until auth check completes
    if (!user) {
      // Only redirect if there is no token at all (genuine non-logged-in user)
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/');
      }
    } else if (!user.hasKey) {
      setActiveTab('keys'); // Force key generation first if user has no keys
    }
  }, [user, loading, navigate]);

  // Show loading while auth is being verified
  if (loading) {
    return (
      <div className="dashboard-wrapper-dark" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', color: '#8c8f9c', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
          <Loader2 className="animate-spin" size={28} style={{ color: '#10b981' }} />
          <span>Memverifikasi sesi...</span>
        </div>
      </div>
    );
  }

  if (!user) return null;

  // 1. myFiles: files destined for me (includes my own uploads and files shared to me)
  const myFiles = shares.filter(share => share.receiver_username === user.username);
  
  // 2. sharedFiles: files sent by me to someone else
  const sharedFiles = shares.filter(share => share.sender_username === user.username && share.receiver_username !== user.username);

  // Filtering based on search query
  const getFilteredList = (list) => {
    return list.filter(share => 
      share.original_file_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      share.share_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      share.sender_username.toLowerCase().includes(searchQuery.toLowerCase()) ||
      share.receiver_username.toLowerCase().includes(searchQuery.toLowerCase())
    );
  };

  const filteredMyFiles = getFilteredList(myFiles);
  const filteredSharedFiles = getFilteredList(sharedFiles);

  // Copy helper
  const handleCopyText = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Verify recipient for sharing
  const verifySharingRecipient = async () => {
    const recipient = sharingRecipient.trim();
    if (!recipient) return;
    if (recipient === user.username) {
      setShareError("Tidak dapat membagikan berkas ke diri sendiri.");
      return;
    }
    setVerifyingRecipient(true);
    setShareError('');
    setSharingRecipientPubKey(null);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/keys/${recipient}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Penerima tidak ditemukan atau belum mendaftarkan kunci.');
      setSharingRecipientPubKey(data.publicKeyBytes);
    } catch (err) {
      setShareError(err.message);
    } finally {
      setVerifyingRecipient(false);
    }
  };

  // Share action: download -> decrypt -> re-encrypt -> upload
  const handleShareFile = async () => {
    if (!sharingRecipientPubKey || !selectedShare) return;
    const recipient = sharingRecipient.trim();
    if (recipient === user.username) {
      setShareError("Tidak dapat membagikan berkas ke diri sendiri.");
      return;
    }
    setSharing(true);
    setShareError('');
    setShareSuccessCode('');

    try {
      // 1. Get current user private key
      const privateKeyText = await getPrivateKey(user.username);
      if (!privateKeyText) {
        throw new Error('Kunci privat Anda tidak ditemukan di browser ini. Tidak dapat mendekripsi berkas untuk dibagikan.');
      }

      // 2. Download the encrypted personal file
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/shares/${selectedShare.share_id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Gagal mengunduh berkas personal dari server.');
      }

      const mlkemCiphertextKeyBase64 = res.headers.get('X-Ciphertext-Key');
      const originalFileName = decodeURIComponent(res.headers.get('X-Original-File-Name') || selectedShare.original_file_name);
      const encryptedArrayBuffer = await res.arrayBuffer();

      // 3. Decrypt locally with current user private key
      const decryptedBlob = await decryptFileFromSender(encryptedArrayBuffer, mlkemCiphertextKeyBase64, privateKeyText);

      // 4. Encrypt locally with recipient public key
      const { encryptedBlob: targetEncryptedBlob, mlkemCiphertextKey: targetMlkemCiphertextKey } = await encryptFileForRecipient(decryptedBlob, sharingRecipientPubKey);

      // 5. Upload new share record to server
      const formData = new FormData();
      formData.append('mlkemCiphertextKey', targetMlkemCiphertextKey);
      formData.append('originalFileName', originalFileName);
      formData.append('mimeType', selectedShare.mime_type || 'application/octet-stream');
      formData.append('receiverUsername', sharingRecipient.trim());
      formData.append('file', targetEncryptedBlob, 'encrypted.bin');

      const uploadRes = await fetch('/api/shares', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });
      const uploadData = await uploadRes.json();

      if (!uploadRes.ok) throw new Error(uploadData.error || 'Gagal mengunggah berkas terenkripsi baru ke server.');

      setShareSuccessCode(uploadData.shareId);
      
      // Clear forms
      setSharingRecipient('');
      setSharingRecipientPubKey(null);

      // Refresh list to show in Shared list
      fetchShares();
    } catch (err) {
      setShareError(err.message);
    } finally {
      setSharing(false);
    }
  };

  // Regenerate claim code and extend expiration for a shared file
  const handleRefreshClaimCode = async (share) => {
    if (!share) return;
    setRefreshingCode(true);
    setShareError('');
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/shares/${share.share_id}/refresh`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memperbarui kode klaim.');
      
      await fetchShares();
      const updatedShare = {
        ...share,
        share_id: data.newShareId,
        expires_at: data.expiresAt
      };
      setSelectedShare(updatedShare);
    } catch (err) {
      setShareError(err.message);
    } finally {
      setRefreshingCode(false);
    }
  };

  // Direct download and decryption for received/personal files
  const handleDownloadAndDecrypt = async (share) => {
    setDecrypting(true);
    setDecryptError('');
    setDecryptSuccess(false);

    try {
      // 1. Fetch user private key
      const privateKeyText = await getPrivateKey(user.username);
      if (!privateKeyText) {
        throw new Error('Kunci privat tidak ditemukan di browser ini. Mohon buka tab Kunci Kuantum untuk memulihkan.');
      }

      // 2. Download encrypted payload
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/shares/${share.share_id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Gagal mengunduh file dari server.');
      }

      const mlkemCiphertextKeyBase64 = res.headers.get('X-Ciphertext-Key');
      const originalFileName = decodeURIComponent(res.headers.get('X-Original-File-Name') || share.original_file_name);
      const encryptedArrayBuffer = await res.arrayBuffer();

      // 3. Client-side decapsulation and AES decryption
      const decryptedBlob = await decryptFileFromSender(encryptedArrayBuffer, mlkemCiphertextKeyBase64, privateKeyText);

      // 4. Download file
      const url = URL.createObjectURL(decryptedBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = originalFileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setDecryptSuccess(true);
      setTimeout(() => setDecryptSuccess(false), 3000);
    } catch (err) {
      setDecryptError(err.message);
    } finally {
      setDecrypting(false);
    }
  };

  // Direct download of the encrypted raw file
  const handleDownloadEncryptedRaw = async (share) => {
    setDecrypting(true);
    setDecryptError('');
    setDecryptSuccess(false);

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/shares/${share.share_id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Gagal mengunduh file dari server.');
      }

      const mlkemCiphertextKeyBase64 = res.headers.get('X-Ciphertext-Key');
      const originalFileName = decodeURIComponent(res.headers.get('X-Original-File-Name') || share.original_file_name);
      const mimeType = share.mime_type || 'application/octet-stream';
      const encryptedBlob = await res.blob();

      // Bundle key and file info into a .qsenc format so it can be decrypted in the QuickTool page
      const headerObj = {
        key: mlkemCiphertextKeyBase64,
        name: originalFileName,
        type: mimeType
      };
      const headerStr = JSON.stringify(headerObj);
      const QS_SEP = "\n--QS_SEP--\n";
      const keyBlob = new Blob([headerStr + QS_SEP]);
      const finalBlob = new Blob([keyBlob, encryptedBlob], { type: 'application/octet-stream' });

      const url = URL.createObjectURL(finalBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${originalFileName}.qsenc`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setDecryptSuccess(true);
      setTimeout(() => setDecryptSuccess(false), 3000);
    } catch (err) {
      setDecryptError(err.message);
    } finally {
      setDecrypting(false);
    }
  };

  // Client-side decrypt and preview image
  const handleLoadImagePreview = async (share) => {
    setPreviewLoading(true);
    setDecryptError('');
    try {
      const privateKeyText = await getPrivateKey(user.username);
      if (!privateKeyText) {
        throw new Error('Kunci privat tidak ditemukan di browser ini. Mohon buka tab Kunci Kuantum.');
      }
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/shares/${share.share_id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Gagal mengunduh file.');
      }
      
      const mlkemCiphertextKeyBase64 = res.headers.get('X-Ciphertext-Key');
      const encryptedArrayBuffer = await res.arrayBuffer();
      const decryptedBlob = await decryptFileFromSender(encryptedArrayBuffer, mlkemCiphertextKeyBase64, privateKeyText);
      
      const url = URL.createObjectURL(decryptedBlob);
      setDecryptedPreviewUrl(url);
      setPreviewingImageFileId(share.share_id);
    } catch (err) {
      setDecryptError(err.message);
    } finally {
      setPreviewLoading(false);
    }
  };

  return (
    <div className="dashboard-wrapper-dark">
      {/* 1. SIDEBAR PANEL */}
      <aside className="sidebar-panel">
        <div>
          <div className="sidebar-brand-area">
            <div className="sidebar-brand-symbol"></div>
            <span>QuantumShare</span>
          </div>

          <div className="sidebar-menu-list">
            <div 
              className={`sidebar-menu-item ${activeTab === 'files' ? 'active' : ''}`}
              onClick={() => { if(user.hasKey) { setActiveTab('files'); setSelectedShare(null); } }}
              style={{ opacity: user.hasKey ? 1 : 0.5, cursor: user.hasKey ? 'pointer' : 'not-allowed' }}
            >
              <Folder size={18} />
              <span>Dashboard / Files</span>
            </div>

            <div 
              className={`sidebar-menu-item ${activeTab === 'upload' ? 'active' : ''}`}
              onClick={() => { if(user.hasKey) { setActiveTab('upload'); setSelectedShare(null); } }}
              style={{ opacity: user.hasKey ? 1 : 0.5, cursor: user.hasKey ? 'pointer' : 'not-allowed' }}
            >
              <UploadCloud size={18} />
              <span>Upload Files</span>
            </div>

            <div 
              className={`sidebar-menu-item ${activeTab === 'receive' ? 'active' : ''}`}
              onClick={() => { if(user.hasKey) { setActiveTab('receive'); setSelectedShare(null); } }}
              style={{ opacity: user.hasKey ? 1 : 0.5, cursor: user.hasKey ? 'pointer' : 'not-allowed' }}
            >
              <Download size={18} />
              <span>Terima File</span>
            </div>

            <div 
              className={`sidebar-menu-item ${activeTab === 'shared' ? 'active' : ''}`}
              onClick={() => { if(user.hasKey) { setActiveTab('shared'); setSelectedShare(null); } }}
              style={{ opacity: user.hasKey ? 1 : 0.5, cursor: user.hasKey ? 'pointer' : 'not-allowed' }}
            >
              <Share2 size={18} />
              <span>Shared</span>
            </div>

            <div 
              className={`sidebar-menu-item ${activeTab === 'keys' ? 'active' : ''}`}
              onClick={() => { setActiveTab('keys'); setSelectedShare(null); }}
            >
              <KeyRound size={18} />
              <span>Kunci Kuantum</span>
              {!user.hasKey && (
                <span className="dashboard-badge info" style={{ fontSize: '0.6rem', padding: '0.1rem 0.3rem', marginLeft: 'auto' }}>
                  Belum Aktif
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="sidebar-bottom-area">
          {/* Storage Info Widget */}
          <div className="sidebar-storage-widget">
            <div className="storage-widget-header" style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#10b981' }}>
              <HardDrive size={14} />
              <span>Penyimpanan Laptop</span>
            </div>
            <div className="storage-available-text" style={{ lineHeight: '1.4', marginTop: '0.25rem', color: '#8c8f9c' }}>
              Tersimpan di hard disk lokal laptop Anda. Keamanan Zero-Knowledge.
            </div>
          </div>

          <a href="#" className="sidebar-action-link" onClick={(e) => e.preventDefault()}>
            <HelpCircle size={16} />
            <span>Customer Support</span>
          </a>
          <a href="#" className="sidebar-action-link" onClick={(e) => e.preventDefault()}>
            <Settings size={16} />
            <span>Settings</span>
          </a>

          {/* Profile bar */}
          <div className="sidebar-profile-bar">
            <div className="profile-avatar-circle">
              {user.username.substring(0, 2).toUpperCase()}
            </div>
            <div className="profile-info-text">
              <div className="profile-name">{user.username}</div>
            </div>
            <button className="profile-logout-btn" onClick={logout} title="Log out">
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* 2. MAIN CONTENT PANEL */}
      <main className="main-content-panel">
        {/* Top Header Bar */}
        <header className="top-toolbar">
          <div className="breadcrumbs-area">
            <span>Home</span>
            <ChevronRight size={14} style={{ verticalAlign: 'middle', margin: '0 0.4rem' }} />
            <span className="active-crumb">
              {activeTab === 'files' && 'My Files'}
              {activeTab === 'upload' && 'Upload Files'}
              {activeTab === 'receive' && 'Terima File'}
              {activeTab === 'shared' && 'Shared Files'}
              {activeTab === 'keys' && 'Inisialisasi Kunci'}
            </span>
          </div>

          <div className="toolbar-actions-right">
            {(activeTab === 'files' || activeTab === 'shared') && (
              <div className="toolbar-search-container">
                <Search size={14} className="toolbar-search-icon" />
                <input 
                  type="text" 
                  className="toolbar-search-input" 
                  placeholder="Cari file..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <span className="toolbar-search-badge">Ctrl K</span>
              </div>
            )}

            {user.hasKey && activeTab === 'files' && (
              <button className="toolbar-button primary" onClick={() => setActiveTab('upload')}>
                <UploadCloud size={14} />
                <span>Upload</span>
              </button>
            )}

            <button className="toolbar-icon-toggle">
              <Moon size={16} />
            </button>
          </div>
        </header>

        {/* Scrollable Work Area */}
        <div className="workspace-scrollable">
          {!user.hasKey && activeTab !== 'keys' && (
            <div className="dashboard-alert-message info">
              <Info size={18} />
              <span>
                <strong>Kunci Kuantum Diperlukan:</strong> Sebelum dapat menggunakan fitur Upload, Terima, atau Share, Anda wajib membuat pasangan kunci post-quantum ML-KEM. Buka tab <strong>Kunci Kuantum</strong> untuk memulai.
              </span>
            </div>
          )}

          {/* TAB 1: FILES LIST / EXPLORER (My Personal Space & Shared with Me) */}
          {activeTab === 'files' && (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: '700' }}>Berkas Saya (My Drive)</h3>
                <div style={{ display: 'flex', gap: '0.25rem' }}>
                  <button className="toolbar-icon-toggle"><List size={16} /></button>
                  <button className="toolbar-icon-toggle"><Grid size={16} /></button>
                </div>
              </div>

              {loadingShares ? (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '4rem 0' }}>
                  <span style={{ color: '#8c8f9c' }}>Memuat daftar berkas...</span>
                </div>
              ) : filteredMyFiles.length === 0 ? (
                <div className="dashboard-empty-state">
                  <Folder size={48} />
                  <h3>Belum Ada Berkas</h3>
                  <p>Unggah file ke penyimpanan pribadi Anda atau terima berkas dari pengguna lain.</p>
                  {user.hasKey && (
                    <button 
                      className="dashboard-btn-success" 
                      style={{ marginTop: '1.25rem' }} 
                      onClick={() => setActiveTab('upload')}
                    >
                      <UploadCloud size={16} />
                      <span>Upload Berkas Pertama</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="files-table-container">
                  <table className="files-table">
                    <thead>
                      <tr>
                        <th style={{ width: '40px' }}></th>
                        <th>Nama File</th>
                        <th>Kategori</th>
                        <th>Pengirim</th>
                        <th>Ukuran</th>
                        <th>Dibuat</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredMyFiles.map(share => {
                        const isPersonal = share.sender_username === share.receiver_username;
                        const isSelected = selectedShare?.share_id === share.share_id;
                        return (
                          <tr 
                            key={share.share_id} 
                            className={isSelected ? 'selected' : ''}
                            onClick={() => setSelectedShare(share)}
                          >
                            <td>
                              <label className="checkbox-custom-container" onClick={(e) => e.stopPropagation()}>
                                <input 
                                  type="checkbox" 
                                  className="checkbox-custom-input" 
                                  checked={isSelected}
                                  onChange={() => setSelectedShare(isSelected ? null : share)}
                                />
                                <span className="checkbox-custom-box">
                                  <Check size={10} strokeWidth={3} />
                                </span>
                              </label>
                            </td>
                            <td>
                              <div className="file-name-cell">
                                {getFileIcon(share.mime_type)}
                                <span>{share.original_file_name}</span>
                              </div>
                            </td>
                            <td>
                              <span className={`dashboard-badge ${isPersonal ? 'info' : 'success'}`}>
                                {isPersonal ? 'Pribadi' : 'Diterima'}
                              </span>
                            </td>
                            <td>
                              <span style={{ color: '#ffffff' }}>
                                {isPersonal ? 'Saya sendiri' : share.sender_username}
                              </span>
                            </td>
                            <td>
                              <span className="file-size-cell">{(share.file_size / (1024 * 1024)).toFixed(2)} MB</span>
                            </td>
                            <td>
                              <span className="file-date-cell">
                                {new Date(share.created_at).toLocaleDateString('id-ID', {
                                  day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
                                })}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: UPLOAD PERSONAL FILES */}
          {activeTab === 'upload' && <UploadPanel onUploadComplete={() => { setActiveTab('files'); fetchShares(); }} />}

          {/* TAB 3: RECEIVE FILE BY CODE */}
          {activeTab === 'receive' && <ReceivePanel onDecryptComplete={() => { setActiveTab('files'); fetchShares(); }} />}

          {/* TAB 4: SHARED LIST VIEW */}
          {activeTab === 'shared' && (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: '700' }}>File yang Saya Bagikan (Shared)</h3>
                <div style={{ display: 'flex', gap: '0.25rem' }}>
                  <button className="toolbar-icon-toggle"><List size={16} /></button>
                  <button className="toolbar-icon-toggle"><Grid size={16} /></button>
                </div>
              </div>

              {loadingShares ? (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '4rem 0' }}>
                  <span style={{ color: '#8c8f9c' }}>Memuat daftar berkas...</span>
                </div>
              ) : filteredSharedFiles.length === 0 ? (
                <div className="dashboard-empty-state">
                  <Share2 size={48} />
                  <h3>Belum Ada File Dibagikan</h3>
                  <p>Pilih file pribadi Anda dari tab "Dashboard / Files", kemudian bagikan ke pengguna lain.</p>
                </div>
              ) : (
                <div className="files-table-container">
                  <table className="files-table">
                    <thead>
                      <tr>
                        <th style={{ width: '40px' }}></th>
                        <th>Nama File</th>
                        <th>Penerima</th>
                        <th>Kode Klaim</th>
                        <th>Ukuran</th>
                        <th>Waktu Berbagi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredSharedFiles.map(share => {
                        const isSelected = selectedShare?.share_id === share.share_id;
                        return (
                          <tr 
                            key={share.share_id} 
                            className={isSelected ? 'selected' : ''}
                            onClick={() => setSelectedShare(share)}
                          >
                            <td>
                              <label className="checkbox-custom-container" onClick={(e) => e.stopPropagation()}>
                                <input 
                                  type="checkbox" 
                                  className="checkbox-custom-input" 
                                  checked={isSelected}
                                  onChange={() => setSelectedShare(isSelected ? null : share)}
                                />
                                <span className="checkbox-custom-box">
                                  <Check size={10} strokeWidth={3} />
                                </span>
                              </label>
                            </td>
                            <td>
                              <div className="file-name-cell">
                                {getFileIcon(share.mime_type)}
                                <span>{share.original_file_name}</span>
                              </div>
                            </td>
                            <td>
                              <span style={{ color: '#ffffff', fontWeight: '500' }}>{share.receiver_username}</span>
                            </td>
                            <td>
                              <span 
                                style={{ color: '#10b981', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                                onClick={(e) => { e.stopPropagation(); handleCopyText(share.share_id, `share-code-${share.share_id}`); }}
                              >
                                <span>{share.share_id}</span>
                                {copiedId === `share-code-${share.share_id}` ? <Check size={12} /> : <Copy size={12} />}
                              </span>
                            </td>
                            <td>
                              <span className="file-size-cell">{(share.file_size / (1024 * 1024)).toFixed(2)} MB</span>
                            </td>
                            <td>
                              <span className="file-date-cell">
                                {new Date(share.created_at).toLocaleDateString('id-ID', {
                                  day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
                                })}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 5: KEYS CONFIG */}
          {activeTab === 'keys' && <KeysPanel keyStatus={user.hasKey} onGenerated={() => updateUser({ hasKey: true })} />}
        </div>
      </main>

      {/* 3. PREVIEW DRAWER (RIGHT PANEL) */}
      <aside className="preview-drawer-panel">
        {selectedShare ? (
          <div>
            <div className="drawer-preview-box">
              {getFileIconLarge(selectedShare.mime_type)}
              <div className="drawer-file-name-label">{selectedShare.original_file_name}</div>
              <div className="drawer-file-meta-sub">{(selectedShare.file_size / (1024*1024)).toFixed(2)} MB</div>
            </div>

            {/* TABS SELECTOR */}
            <div style={{ display: 'flex', borderBottom: '1px solid #23252d', marginBottom: '1.25rem' }}>
              <button 
                onClick={() => setDrawerTab('info')}
                style={{
                  flex: 1,
                  padding: '0.75rem 0.5rem',
                  background: 'none',
                  border: 'none',
                  borderBottom: drawerTab === 'info' ? '2px solid #10b981' : '2px solid transparent',
                  color: drawerTab === 'info' ? '#10b981' : '#8c8f9c',
                  fontWeight: '600',
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                Information
              </button>
              <button 
                onClick={() => setDrawerTab('share')}
                style={{
                  flex: 1,
                  padding: '0.75rem 0.5rem',
                  background: 'none',
                  border: 'none',
                  borderBottom: drawerTab === 'share' ? '2px solid #10b981' : '2px solid transparent',
                  color: drawerTab === 'share' ? '#10b981' : '#8c8f9c',
                  fontWeight: '600',
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                Sharing
              </button>
            </div>

            {/* TAB CONTENT: INFORMATION */}
            {drawerTab === 'info' && (
              <div>
                {/* IMAGE PREVIEW FOR IMAGE FILES */}
                {selectedShare.mime_type && selectedShare.mime_type.includes('image') && (
                  <div style={{ marginBottom: '1.25rem', borderBottom: '1px solid #23252d', paddingBottom: '1.25rem' }}>
                    {previewingImageFileId === selectedShare.share_id && decryptedPreviewUrl ? (
                      <div 
                        style={{ position: 'relative', cursor: 'zoom-in', borderRadius: '8px', overflow: 'hidden' }}
                        onClick={() => setIsLightboxOpen(true)}
                      >
                        <img 
                          src={decryptedPreviewUrl} 
                          alt="Decrypted Preview" 
                          style={{ width: '100%', maxHeight: '180px', objectFit: 'cover', display: 'block' }} 
                        />
                        <div style={{
                          position: 'absolute',
                          bottom: '8px',
                          right: '8px',
                          background: 'rgba(0, 0, 0, 0.7)',
                          color: '#ffffff',
                          fontSize: '0.65rem',
                          padding: '3px 8px',
                          borderRadius: '4px',
                          fontWeight: '500',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}>
                          <ZoomIn size={10} />
                          <span>Klik untuk memperbesar</span>
                        </div>
                      </div>
                    ) : (
                      <div style={{ textAlign: 'center' }}>
                        <button 
                          className="dashboard-btn-outline" 
                          style={{ width: '100%', padding: '0.6rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                          onClick={() => handleLoadImagePreview(selectedShare)}
                          disabled={previewLoading}
                        >
                          {previewLoading ? (
                            <span>Memproses Dekripsi...</span>
                          ) : (
                            <>
                              <Unlock size={12} />
                              <span>Dekripsi & Pratonton Gambar</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* DECRYPTION CONTROLS */}
                <div className="drawer-actions-container" style={{ marginBottom: '1.25rem' }}>
                  {selectedShare.receiver_username === user.username ? (
                    <div>
                      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                        <button 
                          className="drawer-btn-block success" 
                          style={{ flex: 2 }}
                          onClick={() => handleDownloadAndDecrypt(selectedShare)}
                          disabled={decrypting}
                        >
                          {decrypting ? (
                            <span>Mendekripsi...</span>
                          ) : (
                            <>
                              <Download size={16} />
                              <span>Dekripsi & Unduh</span>
                            </>
                          )}
                        </button>
                        <button 
                          className="drawer-btn-block" 
                          style={{ flex: 1, background: '#23252d', color: '#8c8f9c' }}
                          onClick={() => handleDownloadEncryptedRaw(selectedShare)}
                          disabled={decrypting}
                        >
                          {decrypting ? (
                            <span>Mengunduh...</span>
                          ) : (
                            <>
                              <Download size={16} />
                              <span>Raw (.enc)</span>
                            </>
                          )}
                        </button>
                      </div>
                      <p style={{ fontSize: '0.675rem', color: '#8c8f9c', marginTop: '0.5rem', lineHeight: '1.4', display: 'flex', alignItems: 'flex-start', gap: '4px' }}>
                        <Info size={14} style={{ color: '#10b981', flexShrink: 0, marginTop: '1px' }} />
                        <span><strong>Apa gunanya Dekripsi & Unduh?</strong> Berkas ini disimpan di server dalam kondisi terenkripsi (Zero-Knowledge). Tombol ini akan mengunduh paket terenkripsi secara aman, lalu didekripsi secara lokal di browser Anda menggunakan kunci privat kuantum Anda sebelum disimpan ke perangkat Anda.</span>
                      </p>
                    </div>
                  ) : (
                    <div>
                      <div className="dashboard-alert-message info" style={{ padding: '0.65rem', marginBottom: '0.5rem', fontSize: '0.75rem' }}>
                        <Info size={14} />
                        <span>Anda membagikan berkas ini. Penerima ({selectedShare.receiver_username}) yang dapat mendekripsi.</span>
                      </div>
                      <button 
                        className="drawer-btn-block" 
                        style={{ width: '100%', background: '#23252d', color: '#8c8f9c', marginTop: '0.5rem' }}
                        onClick={() => handleDownloadEncryptedRaw(selectedShare)}
                        disabled={decrypting}
                      >
                        {decrypting ? (
                          <span>Mengunduh...</span>
                        ) : (
                          <>
                            <Download size={16} />
                            <span>Unduh File Terenkripsi (.enc)</span>
                          </>
                        )}
                      </button>
                      <p style={{ fontSize: '0.675rem', color: '#8c8f9c', marginTop: '0.5rem', lineHeight: '1.4', textAlign: 'center' }}>
                        (Anda hanya bisa mengunduh file dalam wujud ciphertext)
                      </p>
                    </div>
                  )}

                  {decryptError && (
                    <div className="dashboard-alert-message error" style={{ padding: '0.65rem', fontSize: '0.75rem', marginTop: '0.5rem' }}>
                      <AlertCircle size={14} />
                      <span>{decryptError}</span>
                    </div>
                  )}

                  {decryptSuccess && (
                    <div className="dashboard-alert-message success" style={{ padding: '0.65rem', fontSize: '0.75rem', marginTop: '0.5rem' }}>
                      <CheckCircle2 size={14} />
                      <span>Berhasil didekripsi & diunduh!</span>
                    </div>
                  )}
                </div>

                {/* DETAILED INFORMATION */}
                <div className="drawer-section-title">Informasi Berkas</div>
                <div className="drawer-meta-list">
                  <div className="drawer-meta-item">
                    <span className="drawer-meta-label">Kode Klaim:</span>
                    <span 
                      className="drawer-meta-value" 
                      style={{ color: '#10b981', cursor: 'pointer', fontWeight: 'bold', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                      onClick={() => handleCopyText(selectedShare.share_id, 'claim-code')}
                    >
                      <span>{selectedShare.share_id}</span>
                      {copiedId === 'claim-code' ? <Check size={12} /> : <Copy size={12} />}
                    </span>
                  </div>
                  <div className="drawer-meta-item">
                    <span className="drawer-meta-label">Pengirim:</span>
                    <span className="drawer-meta-value">{selectedShare.sender_username === user.username ? 'Saya sendiri' : selectedShare.sender_username}</span>
                  </div>
                  <div className="drawer-meta-item">
                    <span className="drawer-meta-label">Penerima:</span>
                    <span className="drawer-meta-value">{selectedShare.receiver_username === user.username ? 'Saya sendiri' : selectedShare.receiver_username}</span>
                  </div>
                  <div className="drawer-meta-item">
                    <span className="drawer-meta-label">Kedaluwarsa:</span>
                    <span className="drawer-meta-value" style={{ color: '#ef4444' }}>
                      {new Date(selectedShare.expires_at).toLocaleDateString('id-ID', {
                        day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
                      })}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* TAB CONTENT: SHARING */}
            {drawerTab === 'share' && (
              <div>
                {/* 1. If personal upload -> Show share form */}
                {selectedShare.sender_username === selectedShare.receiver_username && selectedShare.receiver_username === user.username ? (
                  <div>
                    <div className="drawer-section-title" style={{ color: '#10b981' }}>Bagi Berkas (Share)</div>
                    <p style={{ fontSize: '0.725rem', color: '#8c8f9c', marginBottom: '0.75rem', lineHeight: '1.4' }}>
                      Bagikan file pribadi Anda ke pengguna lain secara terenkripsi post-quantum.
                    </p>

                    {shareError && (
                      <div className="dashboard-alert-message error" style={{ padding: '0.5rem 0.75rem', fontSize: '0.725rem', marginBottom: '0.75rem' }}>
                        <AlertCircle size={12} />
                        <span>{shareError}</span>
                      </div>
                    )}

                    {shareSuccessCode && (
                      <div className="dashboard-alert-message success" style={{ padding: '0.5rem 0.75rem', fontSize: '0.725rem', marginBottom: '0.75rem', flexDirection: 'column', alignItems: 'flex-start', gap: '0.25rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <CheckCircle2 size={12} />
                          <span>Berhasil Dibagikan!</span>
                        </div>
                        <div>Kode: <strong style={{ color: '#ffffff', fontSize: '0.85rem' }}>{shareSuccessCode}</strong></div>
                      </div>
                    )}

                    <div className="dashboard-form-group" style={{ marginBottom: '0.75rem' }}>
                      <div className="dashboard-input-btn-group">
                        <input 
                          type="text" 
                          className="dashboard-input-field" 
                          placeholder="Username Penerima" 
                          value={sharingRecipient} 
                          onChange={(e) => { 
                            const val = e.target.value;
                            setSharingRecipient(val); 
                            setSharingRecipientPubKey(null); 
                            if (val.trim() === user.username) {
                              setShareError("Tidak dapat membagikan berkas ke diri sendiri.");
                            } else {
                              setShareError(''); 
                            }
                          }}
                          style={{ padding: '0.45rem 0.75rem', fontSize: '0.8rem' }}
                          disabled={sharing}
                        />
                        <button 
                          className="dashboard-btn-outline" 
                          style={{ padding: '0.45rem 0.75rem', fontSize: '0.8rem' }}
                          onClick={verifySharingRecipient} 
                          disabled={verifyingRecipient || !sharingRecipient || sharing}
                        >
                          {verifyingRecipient ? '...' : 'Cek'}
                        </button>
                      </div>
                      {sharingRecipientPubKey && (
                        <div className="dashboard-alert-message success" style={{ marginTop: '0.45rem', padding: '0.35rem 0.5rem', marginBottom: 0, fontSize: '0.7rem' }}>
                          <ShieldCheck size={12} />
                          <span>Penerima Valid (Kunci Publik Siap)</span>
                        </div>
                      )}
                    </div>

                    <button 
                      className="drawer-btn-block success" 
                      style={{ padding: '0.5rem', fontSize: '0.8rem' }}
                      onClick={handleShareFile}
                      disabled={!sharingRecipientPubKey || sharing}
                    >
                      {sharing ? 'Memproses Sharing...' : 'Bagikan Berkas'}
                    </button>
                  </div>
                ) : selectedShare.sender_username === user.username && selectedShare.receiver_username !== user.username ? (
                  // 2. If already shared by me to someone else -> Show public links & claim code
                  <div>
                    <div className="drawer-section-title" style={{ color: '#10b981' }}>Tautan Berbagi Aktif</div>
                    <p style={{ fontSize: '0.725rem', color: '#8c8f9c', marginBottom: '1rem', lineHeight: '1.4' }}>
                      Berkas ini telah dibagikan ke pengguna <strong>{selectedShare.receiver_username}</strong>. Berikan kode klaim di bawah untuk mengunduh.
                    </p>

                    {shareError && (
                      <div className="dashboard-alert-message error" style={{ padding: '0.5rem 0.75rem', fontSize: '0.725rem', marginBottom: '0.75rem' }}>
                        <AlertCircle size={12} />
                        <span>{shareError}</span>
                      </div>
                    )}

                    <div className="drawer-share-widget" style={{ marginBottom: '1.25rem' }}>
                      <div className="drawer-share-header">
                        <span className="drawer-share-title">Tautan Publik</span>
                      </div>
                      <div className="drawer-share-input-row">
                        <input 
                          type="text" 
                          className="drawer-share-url-input" 
                          value={`${window.location.origin}/api/shares/${selectedShare.share_id}`} 
                          readOnly 
                        />
                        <button 
                          className="drawer-share-copy-btn"
                          onClick={() => handleCopyText(`${window.location.origin}/api/shares/${selectedShare.share_id}`, 'share-link')}
                        >
                          {copiedId === 'share-link' ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
                        </button>
                      </div>
                    </div>

                    <div style={{ background: 'rgba(16, 185, 129, 0.05)', border: '1px solid rgba(16, 185, 129, 0.15)', borderRadius: '6px', padding: '0.75rem', textAlign: 'center' }}>
                      <span style={{ display: 'block', fontSize: '0.7rem', color: '#8c8f9c', marginBottom: '0.25rem' }}>KODE KLAIM PENERIMA</span>
                      <strong 
                        style={{ fontSize: '1.1rem', color: '#10b981', letterSpacing: '1px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px', justifyContent: 'center', width: '100%' }}
                        onClick={() => handleCopyText(selectedShare.share_id, 'claim-copy')}
                      >
                        <span>{selectedShare.share_id}</span>
                        {copiedId === 'claim-copy' ? <Check size={14} /> : <Copy size={14} />}
                      </strong>
                    </div>

                    <button 
                      className="drawer-btn-block primary" 
                      style={{ marginTop: '0.75rem', padding: '0.5rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                      onClick={() => handleRefreshClaimCode(selectedShare)}
                      disabled={refreshingCode}
                    >
                      {refreshingCode ? (
                        <span>Memproses Perbaruan...</span>
                      ) : (
                        <>
                          <RotateCw size={12} className={refreshingCode ? 'animate-spin' : ''} />
                          <span>Perbarui Kode & Perpanjang Waktu</span>
                        </>
                      )}
                    </button>
                  </div>
                ) : (
                  // 3. Shared to me -> Cannot share
                  <div style={{ textAlign: 'center', padding: '2rem 1rem', color: '#8c8f9c' }}>
                    <Share2 size={24} style={{ marginBottom: '0.5rem', opacity: 0.3 }} />
                    <h4 style={{ fontSize: '0.85rem', color: '#ffffff', fontWeight: '600' }}>Pembagian Terbatas</h4>
                    <p style={{ fontSize: '0.725rem', marginTop: '0.25rem', lineHeight: '1.4' }}>
                      Berkas ini dibagikan kepada Anda oleh <strong>{selectedShare.sender_username}</strong>. Hanya pemilik asli berkas yang dapat membagikannya kembali ke pengguna lain.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#8c8f9c', textAlign: 'center' }}>
            <Folder size={32} style={{ marginBottom: '0.75rem', opacity: 0.2 }} />
            <h4 style={{ fontSize: '0.85rem', fontWeight: '600', color: '#ffffff' }}>Tidak ada berkas terpilih</h4>
            <p style={{ fontSize: '0.75rem', maxWidth: '200px', marginTop: '0.25rem' }}>Pilih satu berkas untuk melihat detail dan opsi dekripsi.</p>
          </div>
        )}
      </aside>

      {/* LIGHTBOX OVERLAY FOR IMAGE ENLARGING */}
      {isLightboxOpen && decryptedPreviewUrl && (
        <div 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.9)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '2rem',
            cursor: 'zoom-out'
          }}
          onClick={() => setIsLightboxOpen(false)}
        >
          <button 
            style={{
              position: 'absolute',
              top: '20px',
              right: '20px',
              background: 'rgba(255,255,255,0.1)',
              border: 'none',
              color: '#fff',
              fontSize: '1.5rem',
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
            onClick={() => setIsLightboxOpen(false)}
          >
            <X size={24} />
          </button>
          <img 
            src={decryptedPreviewUrl} 
            alt="Enlarged preview" 
            style={{ 
              maxWidth: '90%', 
              maxHeight: '90%', 
              objectFit: 'contain', 
              borderRadius: '8px', 
              boxShadow: '0 10px 25px rgba(0,0,0,0.5)' 
            }} 
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}

// File icon selector helper
function getFileIcon(mime) {
  if (!mime) return <FileText size={18} className="file-name-icon" />;
  if (mime.includes('image')) return <FileImage size={18} className="file-name-icon" style={{ color: '#3b82f6' }} />;
  if (mime.includes('pdf')) return <FileCode size={18} className="file-name-icon" style={{ color: '#ef4444' }} />;
  return <FileText size={18} className="file-name-icon" />;
}

function getFileIconLarge(mime) {
  if (!mime) return <FileText size={48} />;
  if (mime.includes('image')) return <FileImage size={48} style={{ color: '#3b82f6' }} />;
  if (mime.includes('pdf')) return <FileCode size={48} style={{ color: '#ef4444' }} />;
  return <FileText size={48} />;
}

// --- SUB-PANEL: UPLOAD PERSONAL FILES (Drive-like style) ---
function UploadPanel({ onUploadComplete }) {
  const { user } = useAuth();
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [myPubKey, setMyPubKey] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const fileInputRef = useRef(null);

  // Fetch current user's public key to encrypt the file for themselves
  useEffect(() => {
    const fetchMyPublicKey = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(`/api/keys/${user.username}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        if (data.success) {
          setMyPubKey(data.publicKeyBytes);
        } else {
          setError('Gagal memuat kunci publik Anda. Silakan inisialisasi kunci kuantum terlebih dahulu.');
        }
      } catch (err) {
        setError('Gagal memuat kunci publik Anda.');
      }
    };
    fetchMyPublicKey();
  }, [user]);

  const handleUpload = async () => {
    if (!file || !myPubKey) return;
    setLoading(true);
    setError('');
    setSuccess(false);

    try {
      // 1. Client-side encrypt file using user's own public key
      const { encryptedBlob, mlkemCiphertextKey } = await encryptFileForRecipient(file, myPubKey);

      // 2. Prepare payload
      const formData = new FormData();
      formData.append('mlkemCiphertextKey', mlkemCiphertextKey);
      formData.append('originalFileName', file.name);
      formData.append('mimeType', file.type || 'application/octet-stream');
      formData.append('receiverUsername', user.username); // Upload to self
      formData.append('file', encryptedBlob, 'encrypted.bin');

      // 3. Upload to server
      const token = localStorage.getItem('token');
      const res = await fetch('/api/shares', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || 'Gagal mengunggah berkas ke penyimpanan.');

      setSuccess(true);
      setTimeout(() => {
        setFile(null);
        onUploadComplete();
      }, 1500);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dashboard-view-card" style={{ maxWidth: '650px', margin: '0 auto' }}>
      <h2>Upload Berkas Baru</h2>
      <p className="description">
        File Anda akan dienkripsi di browser secara lokal menggunakan kunci publik Anda sebelum diunggah. Hanya Anda yang dapat mendekripsinya, kecuali Anda memilih untuk membagikannya nanti.
      </p>

      {error && (
        <div className="dashboard-alert-message error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="dashboard-alert-message success">
          <CheckCircle2 size={18} />
          <span>Berkas berhasil terenkripsi & tersimpan di penyimpanan pribadi Anda!</span>
        </div>
      )}

      <div 
        className={`dashboard-drop-zone ${file ? 'dashboard-drop-zone-active' : ''}`}
        onClick={() => { if(myPubKey) fileInputRef.current.click(); }}
        style={{ opacity: myPubKey ? 1 : 0.45, cursor: myPubKey ? 'pointer' : 'not-allowed' }}
      >
        <input 
          type="file" 
          ref={fileInputRef} 
          style={{ display: 'none' }} 
          onChange={(e) => { if (e.target.files[0]) setFile(e.target.files[0]); }} 
        />
        <FileUp size={40} className="dashboard-drop-zone-icon" />
        {file ? (
          <div>
            <h4 style={{ color: '#10b981' }}>{file.name}</h4>
            <p>{(file.size / (1024 * 1024)).toFixed(2)} MB • Klik untuk ganti berkas</p>
          </div>
        ) : (
          <div>
            <h4>Pilih Berkas Anda</h4>
            <p>Maksimal ukuran file: 250 MB</p>
          </div>
        )}
      </div>

      <button 
        className="dashboard-btn-success" 
        style={{ width: '100%' }}
        onClick={handleUpload} 
        disabled={!file || !myPubKey || loading || success}
      >
        {loading ? (
          <span>Mengenkripsi & Mengunggah...</span>
        ) : (
          <>
            <Lock size={16} />
            <span>Enkripsi Secara Lokal & Upload</span>
          </>
        )}
      </button>
    </div>
  );
}

function ReceivePanel({ onDecryptComplete }) {
  const { user } = useAuth();
  const [mode, setMode] = useState('code'); // 'code' | 'file'
  const [claimCode, setClaimCode] = useState('');
  const [localFile, setLocalFile] = useState(null);
  const [useCustomKey, setUseCustomKey] = useState(false);
  const [customPrivateKeyFile, setCustomPrivateKeyFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const fileInputRef = useRef(null);

  const handleReceive = async () => {
    if (!claimCode) return;
    setLoading(true);
    setError('');

    try {
      // 1. Get user private key from IndexedDB
      const privateKeyText = await getPrivateKey(user.username);
      if (!privateKeyText) {
        throw new Error('Kunci privat ML-KEM Anda tidak ditemukan di browser ini. Pastikan Anda berada di perangkat yang sama saat membuat kunci.');
      }

      // 2. Fetch encrypted file payload
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/shares/${claimCode.trim()}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Kode salah, kedaluwarsa, atau Anda tidak diizinkan mendownload file ini.');
      }

      const mlkemCiphertextKeyBase64 = res.headers.get('X-Ciphertext-Key');
      const originalFileName = decodeURIComponent(res.headers.get('X-Original-File-Name') || 'downloaded_file');
      const encryptedArrayBuffer = await res.arrayBuffer();

      // 3. Client-side decapsulation and decrypt
      const decryptedBlob = await decryptFileFromSender(encryptedArrayBuffer, mlkemCiphertextKeyBase64, privateKeyText);

      // 4. Download file
      const url = URL.createObjectURL(decryptedBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = originalFileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        setClaimCode('');
        onDecryptComplete();
      }, 2500);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLocalDecrypt = async () => {
    if (!localFile) return;
    if (useCustomKey && !customPrivateKeyFile) {
      setError('Silakan pilih file Private Key (.pem) Anda terlebih dahulu.');
      return;
    }
    setLoading(true);
    setError('');

    try {
      // 1. Get private key (either custom .pem file or from IndexedDB)
      let privateKeyText = '';
      if (useCustomKey) {
        const fileReader = new FileReader();
        const readKeyPromise = new Promise((resolve, reject) => {
          fileReader.onload = (e) => resolve(e.target.result);
          fileReader.onerror = (e) => reject(new Error('Gagal membaca file private key.'));
        });
        fileReader.readAsText(customPrivateKeyFile);
        privateKeyText = await readKeyPromise;
      } else {
        privateKeyText = await getPrivateKey(user.username);
        if (!privateKeyText) {
          throw new Error('Kunci privat ML-KEM Anda tidak ditemukan di browser ini. Mohon inisialisasi kunci kuantum terlebih dahulu.');
        }
      }

      // 2. Read local file
      const arrayBuffer = await localFile.arrayBuffer();
      const chunk = new Uint8Array(arrayBuffer.slice(0, 2000));
      const decoder = new TextDecoder();
      const chunkStr = decoder.decode(chunk);
      const QS_SEP = "\n--QS_SEP--\n";
      const sepIndexStr = chunkStr.indexOf(QS_SEP);

      if (sepIndexStr === -1) {
        throw new Error("Format file tidak valid atau bukan file .qsenc");
      }

      const headerStr = chunkStr.substring(0, sepIndexStr);
      let mlkemCiphertextKey;
      let originalName = localFile.name.replace(/\.qsenc$/i, '');
      let mimeType = 'application/octet-stream';

      try {
        const headerObj = JSON.parse(headerStr);
        mlkemCiphertextKey = headerObj.key;
        originalName = headerObj.name || originalName;
        mimeType = headerObj.type || mimeType;
      } catch (e) {
        mlkemCiphertextKey = headerStr;
      }

      const encoder = new TextEncoder();
      const headerBytes = encoder.encode(headerStr + QS_SEP);
      const byteOffset = headerBytes.length;
      const actualEncryptedBuffer = arrayBuffer.slice(byteOffset);

      const rawDecryptedBlob = await decryptFileFromSender(
        actualEncryptedBuffer, 
        mlkemCiphertextKey, 
        privateKeyText
      );

      const arrayBufferPlain = await rawDecryptedBlob.arrayBuffer();
      const decryptedBlob = new Blob([arrayBufferPlain], { type: mimeType });

      if (originalName === localFile.name) originalName = 'decrypted_' + localFile.name;

      const url = URL.createObjectURL(decryptedBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = originalName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        setLocalFile(null);
        setCustomPrivateKeyFile(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }, 2500);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dashboard-view-card" style={{ maxWidth: '600px', margin: '0 auto' }}>
      <h2>Terima & Dekripsi Berkas</h2>
      <p className="description">
        Dapatkan kembali file asli yang dilindungi ML-KEM baik secara online via Cloud maupun offline via upload file langsung.
      </p>

      {/* Mode Selector Tab */}
      <div style={{ display: 'flex', gap: '0.5rem', background: '#1e293b', padding: '0.25rem', borderRadius: '8px', marginBottom: '1.5rem' }}>
        <button
          onClick={() => { setMode('code'); setError(''); setSuccess(false); }}
          style={{
            flex: 1,
            padding: '0.6rem',
            background: mode === 'code' ? '#10b981' : 'transparent',
            color: '#ffffff',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '0.85rem',
            fontWeight: '600',
            transition: 'all 0.2s'
          }}
        >
          Gunakan Kode Klaim
        </button>
        <button
          onClick={() => { setMode('file'); setError(''); setSuccess(false); }}
          style={{
            flex: 1,
            padding: '0.6rem',
            background: mode === 'file' ? '#10b981' : 'transparent',
            color: '#ffffff',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '0.85rem',
            fontWeight: '600',
            transition: 'all 0.2s'
          }}
        >
          Dekripsi File .qsenc Lokal
        </button>
      </div>

      {error && (
        <div className="dashboard-alert-message error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="dashboard-alert-message success">
          <CheckCircle2 size={18} />
          <span>Berkas berhasil didekripsi secara lokal & diunduh!</span>
        </div>
      )}

      {mode === 'code' ? (
        <>
          <div className="dashboard-form-group">
            <label>Kode Unik Klaim (Format: 000-000)</label>
            <input 
              type="text" 
              className="dashboard-input-field" 
              placeholder="Contoh: 418-925" 
              value={claimCode} 
              onChange={(e) => setClaimCode(e.target.value)}
              style={{ letterSpacing: '2px', fontWeight: 'bold' }}
            />
          </div>

          <button 
            className="dashboard-btn-success" 
            style={{ width: '100%', marginTop: '1rem' }}
            onClick={handleReceive} 
            disabled={!claimCode || loading || success}
          >
            {loading ? (
              <span>Mengunduh & Mendekripsi...</span>
            ) : (
              <>
                <Download size={16} />
                <span>Mulai Dekripsi & Unduh</span>
              </>
            )}
          </button>
        </>
      ) : (
        <>
          <div className="dashboard-form-group">
            <label>Pilih File Terenkripsi (.qsenc)</label>
            <div 
              onClick={() => fileInputRef.current?.click()}
              style={{
                border: '2px dashed #334155',
                borderRadius: '8px',
                padding: '2rem 1rem',
                textAlign: 'center',
                cursor: 'pointer',
                background: '#0f172a',
                transition: 'border-color 0.2s'
              }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const file = e.dataTransfer.files[0];
                if (file) setLocalFile(file);
              }}
            >
              <FileUp size={36} style={{ color: '#64748b', marginBottom: '0.75rem' }} />
              {localFile ? (
                <div style={{ color: '#10b981', fontWeight: '500' }}>
                  {localFile.name} ({(localFile.size / 1024).toFixed(1)} KB)
                </div>
              ) : (
                <div style={{ color: '#94a3b8', fontSize: '0.9rem' }}>
                  Seret & taruh file <b>.qsenc</b> Anda ke sini, atau klik untuk memilih file
                </div>
              )}
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={(e) => {
                  const file = e.target.files[0];
                  if (file) setLocalFile(file);
                }}
                accept=".qsenc" 
                style={{ display: 'none' }} 
              />
            </div>
          </div>

          {/* Option to use custom private key */}
          <div style={{ marginBottom: '1.5rem' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#94a3b8', fontSize: '0.9rem', cursor: 'pointer', userSelect: 'none' }}>
              <input 
                type="checkbox" 
                checked={useCustomKey} 
                onChange={(e) => {
                  setUseCustomKey(e.target.checked);
                  setCustomPrivateKeyFile(null);
                }}
              />
              <span>Gunakan Kunci Privat Kustom (.pem)</span>
            </label>

            {useCustomKey && (
              <div className="dashboard-form-group" style={{ marginTop: '1rem', animation: 'fadeIn 0.2s ease' }}>
                <label>Pilih File Private Key (.pem)</label>
                <input 
                  type="file" 
                  accept=".pem"
                  className="dashboard-input-field"
                  onChange={(e) => setCustomPrivateKeyFile(e.target.files[0])}
                  style={{ background: '#0f172a', border: '1px solid #334155' }}
                />
              </div>
            )}
          </div>

          <button 
            className="dashboard-btn-success" 
            style={{ width: '100%', marginTop: '1rem' }}
            onClick={handleLocalDecrypt} 
            disabled={!localFile || (useCustomKey && !customPrivateKeyFile) || loading || success}
          >
            {loading ? (
              <span>Mendekripsi File...</span>
            ) : (
              <>
                <Unlock size={16} />
                <span>Dekripsi & Simpan File Asli</span>
              </>
            )}
          </button>
        </>
      )}
    </div>
  );
}

// --- SUB-PANEL: KEYS PAIR CONFIG ---
function KeysPanel({ keyStatus, onGenerated }) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [backupKeyText, setBackupKeyText] = useState('');
  const [importError, setImportError] = useState('');
  const [importSuccess, setImportSuccess] = useState(false);

  const handleImportKey = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImportError('');
    setImportSuccess(false);

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target.result;
        // Parse key using existing parsePrivateKey function
        const { username } = parsePrivateKey(text);
        
        // Validate username matches
        if (username !== user.username) {
          throw new Error(`Kunci privat ini milik pengguna "${username}", bukan "${user.username}".`);
        }

        // Save key to IndexedDB
        await savePrivateKey(user.username, text);
        setBackupKeyText(text);
        setImportSuccess(true);
        if (onGenerated) onGenerated();
      } catch (err) {
        setImportError(err.message || 'Format berkas kunci privat tidak valid.');
      }
    };
    reader.readAsText(file);
  };

  // Try to load key from IndexedDB if active
  useEffect(() => {
    const loadKeyVisual = async () => {
      if (keyStatus && user) {
        const key = await getPrivateKey(user.username);
        if (key) setBackupKeyText(key);
      }
    };
    loadKeyVisual();
  }, [keyStatus, user]);

  const handleGenerateKeys = async () => {
    setLoading(true);
    setError('');
    setSuccess(false);

    try {
      // 1. Generate keys locally in browser
      const { publicKey, secretKey } = generateQuantumKeyPair();

      // 2. Convert public key to base64
      let binary = '';
      for (let i = 0; i < publicKey.byteLength; i++) {
        binary += String.fromCharCode(publicKey[i]);
      }
      const publicKeyBase64 = btoa(binary);

      // 3. Register public key on backend
      const token = localStorage.getItem('token');
      const res = await fetch('/api/keys', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ publicKeyBytes: publicKeyBase64 })
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Gagal mendaftarkan kunci publik di server.');
      }

      // 4. Save Private Key securely inside IndexedDB
      const privFormatted = formatPrivateKey(user.username, secretKey);
      await savePrivateKey(user.username, privFormatted);
      setBackupKeyText(privFormatted);

      // 5. Auto download backup `.priv` file
      const blob = new Blob([privFormatted], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${user.username}_quantum.priv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setSuccess(true);
      setTimeout(() => {
        onGenerated();
      }, 2000);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadBackup = () => {
    if (!backupKeyText) return;
    const blob = new Blob([backupKeyText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${user.username}_quantum.priv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="dashboard-view-card">
      {keyStatus ? (
        <div>
          <h2>Identitas Kunci Kuantum Aktif</h2>
          <p className="description">
            Kunci publik Anda terdaftar di server untuk enkripsi berkas masuk. Kunci privat disimpan secara lokal di browser ini (IndexedDB) dan tidak akan pernah diunggah ke jaringan.
          </p>

          <div className="identity-grid-split">
            <div>
              <div style={{ marginBottom: '1.25rem' }}>
                <span style={{ fontSize: '0.8rem', color: '#8c8f9c', display: 'block', marginBottom: '0.25rem' }}>ID Pemilik Kunci</span>
                <span style={{ fontSize: '1rem', color: '#ffffff', fontWeight: 'bold' }}>{user.username}</span>
              </div>
              <div style={{ marginBottom: '1.25rem' }}>
                <span style={{ fontSize: '0.8rem', color: '#8c8f9c', display: 'block', marginBottom: '0.25rem' }}>Algoritma Kriptografi</span>
                <span className="dashboard-badge success">ML-KEM-768 (FIPS 203)</span>
              </div>
              <div style={{ marginBottom: '1.25rem' }}>
                <span style={{ fontSize: '0.8rem', color: '#8c8f9c', display: 'block', marginBottom: '0.25rem' }}>Lokasi Penyimpanan Lokal</span>
                <span style={{ color: '#10b981', fontSize: '0.85rem' }}>Browser IndexedDB (Zero Knowledge)</span>
              </div>

              <button 
                className="dashboard-btn-outline" 
                onClick={handleDownloadBackup}
                style={{ marginTop: '1rem' }}
              >
                <Download size={16} />
                <span>Unduh Cadangan Kunci (.priv)</span>
              </button>
            </div>

            <div>
              <span style={{ fontSize: '0.8rem', color: '#8c8f9c', display: 'block', marginBottom: '0.45rem' }}>Cadangan Enkripsi Kunci Privat</span>
              {backupKeyText ? (
                <div className="identity-key-visual-box">
                  {backupKeyText}
                </div>
              ) : (
                <div className="key-restore-box" style={{
                  padding: '1.5rem',
                  background: 'rgba(239, 68, 68, 0.05)',
                  border: '1px dashed rgba(239, 68, 68, 0.2)',
                  borderRadius: '12px',
                  textAlign: 'center'
                }}>
                  <AlertCircle size={32} color="#ef4444" style={{ margin: '0 auto 1rem' }} />
                  <h4 style={{ color: '#ef4444', marginBottom: '0.5rem', fontSize: '0.95rem' }}>Kunci Privat Tidak Ditemukan</h4>
                  <p style={{ fontSize: '0.8rem', color: '#8c8f9c', marginBottom: '1rem', lineHeight: '1.4' }}>
                    Kunci privat ML-KEM Anda tidak terdeteksi di browser ini. Anda harus mengunggah file cadangan <strong>.priv</strong> Anda untuk memulihkan kemampuan dekripsi file di browser ini.
                  </p>
                  
                  {importError && (
                    <div className="dashboard-alert-message error" style={{ fontSize: '0.75rem', padding: '0.5rem 0.75rem', marginBottom: '0.75rem', textAlign: 'left' }}>
                      <AlertCircle size={14} />
                      <span>{importError}</span>
                    </div>
                  )}

                  {importSuccess && (
                    <div className="dashboard-alert-message success" style={{ fontSize: '0.75rem', padding: '0.5rem 0.75rem', marginBottom: '0.75rem', textAlign: 'left' }}>
                      <CheckCircle2 size={14} />
                      <span>Kunci privat berhasil diimpor!</span>
                    </div>
                  )}

                  <label className="dashboard-btn-success" style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.6rem 1rem',
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    borderRadius: '8px',
                    margin: '0 auto'
                  }}>
                    <UploadCloud size={16} />
                    <span>Pilih Berkas .priv</span>
                    <input 
                      type="file" 
                      accept=".priv" 
                      onChange={handleImportKey} 
                      style={{ display: 'none' }} 
                    />
                  </label>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div style={{ maxWidth: '650px', margin: '0 auto', textAlign: 'center', padding: '1rem 0' }}>
          <div style={{
            width: '60px',
            height: '60px',
            borderRadius: '50%',
            background: 'rgba(16, 185, 129, 0.1)',
            color: '#10b981',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1.5rem'
          }}>
            <KeyRound size={28} />
          </div>
          <h2>Inisialisasi Pasangan Kunci ML-KEM</h2>
          <p className="description">
            QuantumShare berjalan dengan arsitektur Zero-Knowledge End-to-End. Kunci privat Anda dihasilkan di browser lokal dan tidak pernah meninggalkan perangkat. Anda wajib mengunduh cadangan berkas kunci (`.priv`) untuk digunakan di perangkat lain.
          </p>

          {error && (
            <div className="dashboard-alert-message error" style={{ textAlign: 'left' }}>
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="dashboard-alert-message success" style={{ textAlign: 'left' }}>
              <CheckCircle2 size={18} />
              <span>Kunci berhasil dibuat! Mengunduh berkas kunci privat...</span>
            </div>
          )}

          <button 
            className="dashboard-btn-success" 
            style={{ width: '100%', padding: '1rem', fontSize: '1rem', marginTop: '1rem' }}
            onClick={handleGenerateKeys}
            disabled={loading || success}
          >
            {loading ? (
              <span>Membuat Pasangan Kunci Kuantum...</span>
            ) : (
              <>
                <ShieldCheck size={18} />
                <span>Inisialisasi Kunci (Generate Keypair)</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
