const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const cron = require('node-cron');
const { v4: uuidv4 } = require('uuid');
const pool = require('./db');
const authRoutes = require('./routes/authRoutes');
const { verifyToken } = require('./middleware/authMiddleware');

const app = express();
const PORT = process.env.PORT || 5006;

// Setup uploads directory
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

// Middleware
app.use(cors());
app.use(express.json({ limit: '2mb' })); // For JSON bodies (keys, metadata)

// Favicon handler to avoid browser warnings/errors on API endpoints
app.get('/favicon.ico', (req, res) => res.status(204).end());

// File upload setup using multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    // Generate secure random filename for the encrypted blob on server
    const uniqueName = uuidv4() + '.enc';
    cb(null, uniqueName);
  }
});

// Max file size 250MB
const upload = multer({ 
  storage,
  limits: { fileSize: 250 * 1024 * 1024 } 
});

// --- API Endpoints ---
app.use('/api/auth', authRoutes);

// 1. Register Public Key (Protected)
app.post('/api/keys', verifyToken, async (req, res) => {
  try {
    const { publicKeyBytes } = req.body;
    const userId = req.user.id;
    const username = req.user.username;
    
    if (!publicKeyBytes) {
      return res.status(400).json({ success: false, error: 'publicKeyBytes is required' });
    }

    // Check if user already has a key
    const [existing] = await pool.execute(
      'SELECT id FROM public_keys WHERE user_id = ?',
      [userId]
    );

    if (existing.length > 0) {
      return res.status(400).json({ 
        success: false, 
        error: 'You already have a public key registered.' 
      });
    }

    const id = uuidv4();
    
    // Insert new public key
    await pool.execute(
      `INSERT INTO public_keys (id, user_id, public_key_bytes) 
       VALUES (?, ?, ?)`,
      [id, userId, publicKeyBytes]
    );

    res.json({ success: true, username });
  } catch (error) {
    console.error('Error saving key:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// 2. Get Public Key by Username (Protected)
app.get('/api/keys/:username', verifyToken, async (req, res) => {
  try {
    const { username } = req.params;
    
    const [rows] = await pool.execute(
      `SELECT u.username, pk.public_key_bytes 
       FROM public_keys pk 
       JOIN users u ON pk.user_id = u.id 
       WHERE u.username = ?`,
      [username]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, error: 'User or key not found' });
    }

    res.json({
      success: true,
      username: rows[0].username,
      publicKeyBytes: rows[0].public_key_bytes
    });
  } catch (error) {
    console.error('Error fetching key:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// 2.5 Get My Info (Protected)
app.get('/api/user/me', verifyToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const [keys] = await pool.execute('SELECT id FROM public_keys WHERE user_id = ?', [userId]);
    const hasKey = keys.length > 0;

    res.json({
      success: true,
      user: {
        id: req.user.id,
        username: req.user.username,
        email: req.user.email,
        hasKey
      }
    });
  } catch (error) {
    console.error('Error fetching user info:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Helper to generate 6-digit claim code (e.g., "418-925")
const generateClaimCode = () => {
  const part1 = Math.floor(100 + Math.random() * 900).toString(); // 100-999
  const part2 = Math.floor(100 + Math.random() * 900).toString(); // 100-999
  return `${part1}-${part2}`;
};

// 3. Upload Encrypted File (Protected)
// Expects multipart/form-data with 'file', 'mlkemCiphertextKey', 'originalFileName', 'mimeType', 'receiverUsername'
app.post('/api/shares', verifyToken, upload.single('file'), async (req, res) => {
  try {
    // DEBUG: log what multer parsed
    console.log('[POST /api/shares] req.body:', JSON.stringify(req.body));
    console.log('[POST /api/shares] req.file:', req.file ? { filename: req.file.filename, size: req.file.size, mimetype: req.file.mimetype } : 'NO FILE');

    const { mlkemCiphertextKey, originalFileName, mimeType, receiverUsername } = req.body;
    const file = req.file;
    const senderUserId = req.user.id;

    if (!file || !mlkemCiphertextKey || !receiverUsername) {
      console.log('[POST /api/shares] VALIDATION FAIL → file:', !!file, '| mlkemCiphertextKey:', !!mlkemCiphertextKey, '| receiverUsername:', !!receiverUsername);
      if (file) fs.unlinkSync(file.path);
      return res.status(400).json({ 
        success: false, 
        error: `File, ciphertext key, and receiverUsername are required.` 
      });
    }

    // Get receiver user id
    const [receivers] = await pool.execute('SELECT id FROM users WHERE username = ?', [receiverUsername]);
    if (receivers.length === 0) {
      if (file) fs.unlinkSync(file.path);
      return res.status(404).json({ success: false, error: 'Receiver user not found.' });
    }
    const receiverUserId = receivers[0].id;

    // Generate unique 6 digit code
    let claimCode;
    let isUnique = false;
    let attempts = 0;
    
    while (!isUnique && attempts < 10) {
      claimCode = generateClaimCode();
      const [existing] = await pool.execute('SELECT share_id FROM shared_files WHERE share_id = ?', [claimCode]);
      if (existing.length === 0) {
        isUnique = true;
      }
      attempts++;
    }

    if (!isUnique) {
      fs.unlinkSync(file.path);
      return res.status(500).json({ success: false, error: 'Failed to generate unique claim code' });
    }

    const fileSize = file.size;
    const encryptedFilePath = file.filename;
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await pool.execute(
      `INSERT INTO shared_files 
        (share_id, sender_user_id, receiver_user_id, encrypted_file_path, mlkem_ciphertext_key, original_file_name, mime_type, file_size, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [claimCode, senderUserId, receiverUserId, encryptedFilePath, mlkemCiphertextKey, originalFileName || 'encrypted.bin', mimeType || 'application/octet-stream', fileSize, expiresAt]
    );

    res.json({
      success: true,
      shareId: claimCode,
      expiresAt: expiresAt.toISOString()
    });

  } catch (error) {
    console.error('Error uploading file:', error);
    if (req.file) fs.unlinkSync(req.file.path);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// 3.5. Get Shared Files for User (Protected)
app.get('/api/shares', verifyToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const [rows] = await pool.execute(
      `SELECT sf.share_id, sf.original_file_name, sf.mime_type, sf.file_size, sf.created_at, sf.expires_at, 
              su.username AS sender_username, ru.username AS receiver_username
       FROM shared_files sf
       JOIN users su ON sf.sender_user_id = su.id
       JOIN users ru ON sf.receiver_user_id = ru.id
       WHERE sf.sender_user_id = ? OR sf.receiver_user_id = ?
       ORDER BY sf.created_at DESC`,
      [userId, userId]
    );
    res.json({ success: true, shares: rows });
  } catch (error) {
    console.error('Error fetching shares list:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// 4. Download Encrypted File and Metadata (Protected)
app.get('/api/shares/:shareId', verifyToken, async (req, res) => {
  try {
    const { shareId } = req.params;
    const userId = req.user.id;

    const [rows] = await pool.execute(
      'SELECT * FROM shared_files WHERE share_id = ? AND expires_at > NOW()',
      [shareId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, error: 'File not found or has expired' });
    }

    const fileData = rows[0];
    
    // Only the designated receiver or the sender can download the file
    if (fileData.receiver_user_id !== userId && fileData.sender_user_id !== userId) {
      return res.status(403).json({ success: false, error: 'Unauthorized to access this file.' });
    }

    const filePath = path.join(uploadsDir, fileData.encrypted_file_path);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, error: 'File missing on server' });
    }

    // Since we need to return both metadata and file, we can either:
    // A. Return metadata via JSON, and have client do a second request for the actual file blob
    // B. Or use custom headers for metadata and stream the file.
    // Option B is cleaner for single request.

    res.setHeader('X-Original-File-Name', encodeURIComponent(fileData.original_file_name));
    res.setHeader('X-Mime-Type', fileData.mime_type);
    res.setHeader('X-Ciphertext-Key', fileData.mlkem_ciphertext_key);
    res.setHeader('Access-Control-Expose-Headers', 'X-Original-File-Name, X-Mime-Type, X-Ciphertext-Key');
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Length', fileData.file_size);

    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);

  } catch (error) {
    console.error('Error fetching share:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// 3.5. Refresh Share Code & Expiration (Protected)
app.post('/api/shares/:shareId/refresh', verifyToken, async (req, res) => {
  try {
    const { shareId } = req.params;
    const senderUserId = req.user.id;

    // Check if share exists and was sent by current user
    const [shares] = await pool.execute('SELECT * FROM shared_files WHERE share_id = ?', [shareId]);
    if (shares.length === 0) {
      return res.status(404).json({ success: false, error: 'Shared file record not found.' });
    }

    const share = shares[0];
    if (share.sender_user_id !== senderUserId) {
      return res.status(403).json({ success: false, error: 'You are not authorized to refresh this claim code.' });
    }

    // Generate unique new 6 digit code
    let claimCode;
    let isUnique = false;
    let attempts = 0;
    
    while (!isUnique && attempts < 10) {
      claimCode = generateClaimCode();
      const [existing] = await pool.execute('SELECT share_id FROM shared_files WHERE share_id = ?', [claimCode]);
      if (existing.length === 0) {
        isUnique = true;
      }
      attempts++;
    }

    if (!isUnique) {
      return res.status(500).json({ success: false, error: 'Failed to generate unique claim code.' });
    }

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // Update share_id and expires_at
    await pool.execute(
      'UPDATE shared_files SET share_id = ?, expires_at = ? WHERE share_id = ?',
      [claimCode, expiresAt, shareId]
    );

    res.json({
      success: true,
      newShareId: claimCode,
      expiresAt: expiresAt.toISOString()
    });

  } catch (error) {
    console.error('Error refreshing claim code:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// --- Cron Job for Cleanup ---
// Runs every hour to delete expired files
cron.schedule('0 * * * *', async () => {
  try {
    console.log('Running cleanup cron job...');
    const [expiredRows] = await pool.execute('SELECT share_id, encrypted_file_path FROM shared_files WHERE expires_at <= NOW()');
    
    for (const row of expiredRows) {
      const filePath = path.join(uploadsDir, row.encrypted_file_path);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
      await pool.execute('DELETE FROM shared_files WHERE share_id = ?', [row.share_id]);
      console.log(`Deleted expired share: ${row.share_id}`);
    }
    
    // Delete expired OTP codes to prevent database bloat
    await pool.execute('DELETE FROM otp_codes WHERE expires_at <= NOW()');
    console.log('Expired OTP codes cleaned up.');
  } catch (err) {
    console.error('Error in cleanup cron:', err);
  }
});

app.listen(PORT, () => {
  console.log(`QuantumShare Backend running on http://localhost:${PORT}`);
});
