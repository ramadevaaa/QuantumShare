import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Lock, Upload, Download, ArrowLeft, Key, Unlock, FileText, FileUp, AlertCircle, CheckCircle2 } from 'lucide-react';
import { generateQuantumKeyPair, encryptFileForRecipient, decryptFileFromSender, arrayBufferToBase64, formatPrivateKey } from '../utils/crypto';

export default function QuickTool() {
  const [activeTab, setActiveTab] = useState('encrypt'); // 'encrypt' or 'decrypt'
  
  // Encrypt State
  const [keys, setKeys] = useState(null);
  const [hasDownloadedKey, setHasDownloadedKey] = useState(false);
  const [fileToEncrypt, setFileToEncrypt] = useState(null);
  const [encryptedData, setEncryptedData] = useState(null);
  
  // Decrypt State
  const [fileToDecrypt, setFileToDecrypt] = useState(null);
  const [privateKeyFile, setPrivateKeyFile] = useState(null);
  const [decryptedData, setDecryptedData] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const privKeyInputRef = useRef(null);
  const encryptFileInputRef = useRef(null);
  const decryptFileInputRef = useRef(null);

  const QS_SEP = "\n--QS_SEP--\n";

  // Prevent accidental refresh if keys are generated but not downloaded
  React.useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (keys && !hasDownloadedKey && !encryptedData) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [keys, hasDownloadedKey, encryptedData]);

  // --- ENCRYPT TAB LOGIC ---
  const handleGenerateKeys = () => {
    try {
      setLoading(true);
      setError('');
      setSuccess('');
      setEncryptedData(null);
      setHasDownloadedKey(false);
      
      const keyPair = generateQuantumKeyPair();
      const pubKeyB64 = arrayBufferToBase64(keyPair.publicKey);
      const privKeyText = formatPrivateKey("AnonUser", keyPair.secretKey);
      
      setKeys({
        publicKeyBase64: pubKeyB64,
        privateKeyText: privKeyText
      });
      setSuccess('Kunci berhasil dibuat! Segera unduh Private Key Anda.');
    } catch (err) {
      setError('Gagal membuat kunci: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPrivateKey = () => {
    if (!keys) return;
    const blob = new Blob([keys.privateKeyText], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `my_quantum_private_key.pem`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
    setHasDownloadedKey(true);
  };

  const handleEncrypt = async () => {
    if (!fileToEncrypt || !keys) return;
    try {
      setLoading(true);
      setError('');
      
      const { encryptedBlob, mlkemCiphertextKey } = await encryptFileForRecipient(fileToEncrypt, keys.publicKeyBase64);
      
      // Store original filename and type in header so it can be restored perfectly
      const headerObj = {
        key: mlkemCiphertextKey,
        name: fileToEncrypt.name,
        type: fileToEncrypt.type || 'application/octet-stream'
      };
      const headerStr = JSON.stringify(headerObj);
      
      // Bundle the ciphertext key with the encrypted blob
      const keyBlob = new Blob([headerStr + QS_SEP]);
      const finalBlob = new Blob([keyBlob, encryptedBlob], { type: 'application/octet-stream' });
      
      setEncryptedData({
        blob: finalBlob,
        originalName: fileToEncrypt.name
      });
      setSuccess('File berhasil dienkripsi! Siap untuk diunduh.');
    } catch (err) {
      setError('Enkripsi gagal: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadEncrypted = () => {
    if (!encryptedData) return;
    const url = window.URL.createObjectURL(encryptedData.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${encryptedData.originalName}.qsenc`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  };

  // --- DECRYPT TAB LOGIC ---
  const handleDecrypt = async () => {
    if (!fileToDecrypt || !privateKeyFile) return;
    try {
      setLoading(true);
      setError('');
      setSuccess('');
      setDecryptedData(null);
      
      // Read Private Key text
      const privateKeyText = await privateKeyFile.text();
      
      // Read Encrypted File ArrayBuffer
      const arrayBuffer = await fileToDecrypt.arrayBuffer();
      
      // We need to find the separator to extract the ML-KEM Ciphertext Key
      // Since Javascript doesn't have an easy ArrayBuffer indexOf, we convert the first chunk to string
      // The ML-KEM-768 ciphertext key base64 is ~1452 bytes. Let's read the first 2000 bytes.
      const chunk = new Uint8Array(arrayBuffer.slice(0, 2000));
      const decoder = new TextDecoder();
      const chunkStr = decoder.decode(chunk);
      
      const sepIndexStr = chunkStr.indexOf(QS_SEP);
      if (sepIndexStr === -1) {
        throw new Error("Format file tidak valid atau bukan file .qsenc");
      }
      
      const headerStr = chunkStr.substring(0, sepIndexStr);
      
      let mlkemCiphertextKey;
      let originalName = fileToDecrypt.name.replace(/\.qsenc$/i, '');
      let mimeType = 'application/octet-stream';
      
      try {
        const headerObj = JSON.parse(headerStr);
        mlkemCiphertextKey = headerObj.key;
        originalName = headerObj.name || originalName;
        mimeType = headerObj.type || mimeType;
      } catch(e) {
        // Fallback for older .qsenc files that only stored the key
        mlkemCiphertextKey = headerStr;
      }
      
      // The actual binary data starts after the separator
      // We need to calculate the byte offset of the separator
      // Javascript strings are UTF-16, but TextEncoder gives UTF-8 byte length
      const encoder = new TextEncoder();
      const headerBytes = encoder.encode(headerStr + QS_SEP);
      const byteOffset = headerBytes.length;
      
      const actualEncryptedBuffer = arrayBuffer.slice(byteOffset);
      
      const rawDecryptedBlob = await decryptFileFromSender(
        actualEncryptedBuffer, 
        mlkemCiphertextKey, 
        privateKeyText
      );
      
      // Reconstruct blob with the original Mime Type so the browser knows it's an image/document
      const arrayBufferPlain = await rawDecryptedBlob.arrayBuffer();
      const decryptedBlob = new Blob([arrayBufferPlain], { type: mimeType });
      
      if (originalName === fileToDecrypt.name) originalName = 'decrypted_' + fileToDecrypt.name;

      setDecryptedData({
        blob: decryptedBlob,
        originalName: originalName
      });
      setSuccess('File berhasil didekripsi!');
    } catch (err) {
      setError('Dekripsi gagal: Pastikan Private Key benar dan file tidak rusak. (' + err.message + ')');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadDecrypted = () => {
    if (!decryptedData) return;
    const url = window.URL.createObjectURL(decryptedData.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = decryptedData.originalName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="light-theme-container" style={{ minHeight: '100vh', backgroundColor: '#f6f7f9', padding: '2rem' }}>
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: '#64748b', textDecoration: 'none', marginBottom: '2rem', fontWeight: '500' }}>
          <ArrowLeft size={16} /> Kembali ke Beranda
        </Link>
        
        <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e5e7eb', boxShadow: '0 10px 25px rgba(0,0,0,0.05)', overflow: 'hidden' }}>
          
          {/* Header */}
          <div style={{ background: '#0f172a', padding: '2rem', color: 'white', textAlign: 'center' }}>
            <h1 style={{ fontSize: '2rem', fontWeight: 'bold', margin: '0 0 1rem 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
              <ShieldCheck color="#10b981" size={32} /> QuantumShare Tool
            </h1>
            <p style={{ margin: 0, color: '#94a3b8', fontSize: '1.05rem' }}>
              Enkripsi dan dekripsi file secara lokal di browser Anda. Zero-Trust. Zero-Knowledge. Tanpa Login.
            </p>
          </div>

          {/* Tabs */}
          <div style={{ display: 'flex', borderBottom: '1px solid #e2e8f0' }}>
            <button 
              onClick={() => { setActiveTab('encrypt'); setError(''); setSuccess(''); }}
              style={{ flex: 1, padding: '1.25rem', border: 'none', background: activeTab === 'encrypt' ? '#ffffff' : '#f8fafc', color: activeTab === 'encrypt' ? '#10b981' : '#64748b', fontWeight: '600', fontSize: '1rem', borderBottom: activeTab === 'encrypt' ? '2px solid #10b981' : 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
            >
              <Lock size={18} /> Enkripsi File
            </button>
            <button 
              onClick={() => { setActiveTab('decrypt'); setError(''); setSuccess(''); }}
              style={{ flex: 1, padding: '1.25rem', border: 'none', background: activeTab === 'decrypt' ? '#ffffff' : '#f8fafc', color: activeTab === 'decrypt' ? '#3b82f6' : '#64748b', fontWeight: '600', fontSize: '1rem', borderBottom: activeTab === 'decrypt' ? '2px solid #3b82f6' : 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
            >
              <Unlock size={18} /> Dekripsi File
            </button>
          </div>

          <div style={{ padding: '2rem' }}>
            {error && (
              <div style={{ display: 'flex', gap: '8px', background: '#fee2e2', color: '#b91c1c', padding: '1rem', borderRadius: '6px', marginBottom: '1.5rem', fontSize: '0.9rem', alignItems: 'flex-start' }}>
                <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
                <span>{error}</span>
              </div>
            )}
            {success && (
              <div style={{ display: 'flex', gap: '8px', background: '#d1fae5', color: '#065f46', padding: '1rem', borderRadius: '6px', marginBottom: '1.5rem', fontSize: '0.9rem', alignItems: 'flex-start' }}>
                <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
                <span>{success}</span>
              </div>
            )}

            {/* TAB: ENCRYPT */}
            {activeTab === 'encrypt' && (
              <div>
                {/* Step 1: Generate Key */}
                <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', padding: '1.5rem', marginBottom: '1.5rem' }}>
                  <h3 style={{ fontSize: '1.1rem', margin: '0 0 1rem 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#e0e7ff', color: '#4f46e5', width: '24px', height: '24px', borderRadius: '50%', fontSize: '0.85rem', fontWeight: 'bold' }}>1</span>
                    Persiapan Kunci
                  </h3>
                  <p style={{ fontSize: '0.9rem', color: '#64748b', marginBottom: '1rem' }}>
                    Buat pasangan kunci Kuantum baru. Karena Anda tidak memiliki akun, Anda <strong>wajib mengunduh Private Key</strong> Anda untuk dapat mendekripsi file ini di masa depan.
                  </p>
                  
                  <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                    <button 
                      onClick={handleGenerateKeys}
                      disabled={loading}
                      className="primary-btn"
                      style={{ width: 'auto', flex: 1, minWidth: '200px' }}
                    >
                      <Key size={18} style={{ marginRight: '8px' }} /> {keys ? 'Buat Ulang Kunci' : 'Generate Key Pair'}
                    </button>

                    {keys && (
                      <button 
                        onClick={handleDownloadPrivateKey}
                        className="nav-pill-btn"
                        style={{ flex: 1, minWidth: '200px', background: '#1e293b', color: '#ffffff', borderRadius: '50px', justifyContent: 'center', border: 'none' }}
                      >
                        <Download size={18} style={{ marginRight: '8px' }} /> Unduh Private Key (.pem)
                      </button>
                    )}
                  </div>
                </div>

                {/* Step 2: Encrypt */}
                <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', padding: '1.5rem', opacity: keys ? 1 : 0.5, pointerEvents: keys ? 'auto' : 'none' }}>
                  <h3 style={{ fontSize: '1.1rem', margin: '0 0 1rem 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#e0e7ff', color: '#4f46e5', width: '24px', height: '24px', borderRadius: '50%', fontSize: '0.85rem', fontWeight: 'bold' }}>2</span>
                    Pilih & Enkripsi File
                  </h3>
                  {/* Only show the encrypt block if not yet encrypted */}
                  {!encryptedData && (
                    <>
                      <div 
                        onClick={() => encryptFileInputRef.current?.click()}
                        style={{ border: '2px dashed #cbd5e1', padding: '2rem', textAlign: 'center', borderRadius: '8px', background: '#f8fafc', cursor: 'pointer', marginBottom: '1rem', transition: 'all 0.2s' }}
                        onMouseOver={(e) => e.currentTarget.style.borderColor = '#10b981'}
                        onMouseOut={(e) => e.currentTarget.style.borderColor = '#cbd5e1'}
                      >
                        <input type="file" ref={encryptFileInputRef} style={{ display: 'none' }} onChange={(e) => setFileToEncrypt(e.target.files[0])} />
                        <FileUp size={36} color="#94a3b8" style={{ marginBottom: '0.5rem' }} />
                        {fileToEncrypt ? (
                          <div>
                            <div style={{ fontWeight: '600', color: '#10b981' }}>{fileToEncrypt.name}</div>
                            <div style={{ fontSize: '0.8rem', color: '#64748b' }}>{(fileToEncrypt.size / (1024*1024)).toFixed(2)} MB</div>
                          </div>
                        ) : (
                          <div style={{ color: '#475569' }}>Klik untuk memilih file yang akan dienkripsi</div>
                        )}
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'center' }}>
                        <button 
                          onClick={handleEncrypt}
                          disabled={!fileToEncrypt || loading}
                          className="primary-btn"
                          style={{ width: 'auto', background: '#10b981', color: '#ffffff', borderRadius: '50px', display: 'inline-flex', padding: '0.75rem 2rem' }}
                        >
                          <Lock size={18} style={{ marginRight: '8px' }} /> Enkripsi File
                        </button>
                      </div>
                    </>
                  )}
                </div>

                {/* Step 3: Download */}
                {encryptedData && (
                  <div style={{ marginTop: '1.5rem', background: '#ecfdf5', border: '1px solid #34d399', borderRadius: '8px', padding: '1.5rem', textAlign: 'center' }}>
                    <h3 style={{ margin: '0 0 1rem 0', color: '#065f46' }}>Enkripsi Berhasil!</h3>
                    
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <button 
                        onClick={handleDownloadEncrypted}
                        className="primary-btn"
                        style={{ background: '#059669', color: '#ffffff', borderRadius: '50px', border: 'none', width: 'auto', padding: '0.75rem 2.5rem', boxShadow: '0 4px 6px rgba(5, 150, 105, 0.2)' }}
                      >
                        <Download size={18} style={{ marginRight: '8px' }} /> Unduh File (.qsenc)
                      </button>
                      
                      <div style={{ marginTop: '2rem', paddingTop: '1.5rem', borderTop: '1px solid #a7f3d0', width: '100%', maxWidth: '300px' }}>
                        <p style={{ color: '#065f46', fontSize: '0.9rem', marginBottom: '1rem', fontWeight: '500' }}>Ingin mengenkripsi file lain?</p>
                        <button 
                          onClick={() => { 
                            setEncryptedData(null); 
                            setFileToEncrypt(null); 
                            setKeys(null);
                            setHasDownloadedKey(false);
                            setSuccess(''); 
                          }}
                          className="nav-pill-btn"
                          style={{ background: 'transparent', border: '2px solid #059669', color: '#059669', borderRadius: '50px', width: '100%', justifyContent: 'center' }}
                        >
                          Mulai Sesi Baru
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB: DECRYPT */}
            {activeTab === 'decrypt' && (
              <div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
                  
                  {/* Private Key Input */}
                  <div 
                    onClick={() => privKeyInputRef.current?.click()}
                    style={{ border: '2px dashed #cbd5e1', padding: '1.5rem', textAlign: 'center', borderRadius: '8px', background: '#f8fafc', cursor: 'pointer' }}
                  >
                    <input type="file" accept=".pem,.txt" ref={privKeyInputRef} style={{ display: 'none' }} onChange={(e) => setPrivateKeyFile(e.target.files[0])} />
                    <Key size={32} color="#94a3b8" style={{ marginBottom: '0.5rem' }} />
                    <div style={{ fontWeight: '500', color: '#475569' }}>Masukkan Private Key</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px' }}>{privateKeyFile ? privateKeyFile.name : 'Format .pem atau .txt'}</div>
                  </div>

                  {/* Encrypted File Input */}
                  <div 
                    onClick={() => decryptFileInputRef.current?.click()}
                    style={{ border: '2px dashed #cbd5e1', padding: '1.5rem', textAlign: 'center', borderRadius: '8px', background: '#f8fafc', cursor: 'pointer' }}
                  >
                    <input type="file" accept=".qsenc" ref={decryptFileInputRef} style={{ display: 'none' }} onChange={(e) => setFileToDecrypt(e.target.files[0])} />
                    <FileText size={32} color="#94a3b8" style={{ marginBottom: '0.5rem' }} />
                    <div style={{ fontWeight: '500', color: '#475569' }}>Masukkan File Terenkripsi</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px' }}>{fileToDecrypt ? fileToDecrypt.name : 'Format .qsenc'}</div>
                  </div>

                </div>

                {!decryptedData && (
                  <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <button 
                      onClick={handleDecrypt}
                      disabled={!fileToDecrypt || !privateKeyFile || loading}
                      className="primary-btn"
                      style={{ width: 'auto', background: '#3b82f6', color: '#ffffff', borderRadius: '50px', display: 'inline-flex', padding: '0.75rem 2rem' }}
                    >
                      <Unlock size={18} style={{ marginRight: '8px' }} /> Dekripsi File
                    </button>
                  </div>
                )}

                {/* Download Decrypted */}
                {decryptedData && (
                  <div style={{ marginTop: '1.5rem', background: '#eff6ff', border: '1px solid #93c5fd', borderRadius: '8px', padding: '1.5rem', textAlign: 'center' }}>
                    <h3 style={{ margin: '0 0 1rem 0', color: '#1e3a8a' }}>Dekripsi Berhasil!</h3>
                    
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <button 
                        onClick={handleDownloadDecrypted}
                        className="primary-btn"
                        style={{ background: '#2563eb', color: '#ffffff', borderRadius: '50px', border: 'none', width: 'auto', padding: '0.75rem 2.5rem', boxShadow: '0 4px 6px rgba(37, 99, 235, 0.2)' }}
                      >
                        <Download size={18} style={{ marginRight: '8px' }} /> Unduh File Asli
                      </button>
                      
                      <div style={{ marginTop: '2rem', paddingTop: '1.5rem', borderTop: '1px solid #93c5fd', width: '100%', maxWidth: '300px' }}>
                        <p style={{ color: '#1e3a8a', fontSize: '0.9rem', marginBottom: '1rem', fontWeight: '500' }}>Ingin mendekripsi file lain?</p>
                        <button 
                          onClick={() => { 
                            setDecryptedData(null); 
                            setFileToDecrypt(null); 
                            setPrivateKeyFile(null);
                            setSuccess(''); 
                          }}
                          className="nav-pill-btn"
                          style={{ background: 'transparent', border: '2px solid #2563eb', color: '#2563eb', borderRadius: '50px', width: '100%', justifyContent: 'center' }}
                        >
                          Mulai Sesi Baru
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
}
