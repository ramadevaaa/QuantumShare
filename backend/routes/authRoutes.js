const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const { v4: uuidv4 } = require('uuid');
const pool = require('../db');
const { JWT_SECRET } = require('../middleware/authMiddleware');
const { rateLimit } = require('../middleware/rateLimitMiddleware');

const router = express.Router();

// Define rate limiters to prevent brute-forcing & SMTP spam
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { success: false, error: 'Terlalu banyak percobaan masuk. Silakan coba lagi setelah 15 menit.' }
});

const otpVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { success: false, error: 'Terlalu banyak percobaan verifikasi OTP. Silakan coba lagi setelah 15 menit.' }
});

const otpResendLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 3,
  message: { success: false, error: 'Terlalu banyak permintaan kirim ulang OTP. Silakan coba lagi setelah 15 menit.' }
});

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  secure: false, // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// Generate 6-digit numeric OTP
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// 1. Register User & Send OTP
router.post('/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ success: false, error: 'All fields are required.' });
    }

    // Check if user exists
    const [existing] = await pool.execute('SELECT id FROM users WHERE username = ? OR email = ?', [username, email]);
    if (existing.length > 0) {
      return res.status(400).json({ success: false, error: 'Username or Email already taken.' });
    }

    // Hash password
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);
    const userId = uuidv4();

    // Insert User
    await pool.execute(
      'INSERT INTO users (id, username, email, password_hash, is_verified) VALUES (?, ?, ?, ?, ?)',
      [userId, username, email, passwordHash, false]
    );

    // Generate and store OTP
    const otpCode = generateOTP();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes from now

    await pool.execute(
      'INSERT INTO otp_codes (email, otp_code, expires_at) VALUES (?, ?, ?)',
      [email, otpCode, expiresAt]
    );

    // Send OTP via Email
    const mailOptions = {
      from: process.env.SMTP_FROM,
      to: email,
      subject: 'QuantumShare - Verifikasi Akun',
      text: `Kode verifikasi Anda adalah: ${otpCode}. Kode ini berlaku selama 10 menit.`,
      html: `<h3>Selamat datang di QuantumShare!</h3><p>Kode verifikasi Anda adalah: <strong>${otpCode}</strong></p><p>Kode ini berlaku selama 10 menit.</p>`
    };

    await transporter.sendMail(mailOptions);

    res.json({ success: true, message: 'Registration successful. Please check your email for the OTP.' });
  } catch (error) {
    console.error('Error during registration:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// 2. Verify OTP
router.post('/verify-otp', otpVerifyLimiter, async (req, res) => {
  try {
    const { email, otpCode } = req.body;

    if (!email || !otpCode) {
      return res.status(400).json({ success: false, error: 'Email and OTP code are required.' });
    }

    // Check valid OTP
    const [rows] = await pool.execute(
      'SELECT id FROM otp_codes WHERE email = ? AND otp_code = ? AND expires_at > NOW() ORDER BY created_at DESC LIMIT 1',
      [email, otpCode]
    );

    if (rows.length === 0) {
      return res.status(400).json({ success: false, error: 'Invalid or expired OTP.' });
    }

    // Mark user as verified
    await pool.execute('UPDATE users SET is_verified = TRUE WHERE email = ?', [email]);
    
    // Delete used OTPs for this email
    await pool.execute('DELETE FROM otp_codes WHERE email = ?', [email]);

    res.json({ success: true, message: 'Email verified successfully. You can now login.' });
  } catch (error) {
    console.error('Error verifying OTP:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// 2.5. Resend OTP
router.post('/resend-otp', otpResendLimiter, async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, error: 'Email is required.' });
    }

    // Check if user exists and is already verified
    const [users] = await pool.execute('SELECT is_verified FROM users WHERE email = ?', [email]);
    if (users.length === 0) {
      return res.status(404).json({ success: false, error: 'User not registered.' });
    }

    if (users[0].is_verified) {
      return res.status(400).json({ success: false, error: 'Account is already verified. Please login.' });
    }

    // Delete any old OTP codes for this email
    await pool.execute('DELETE FROM otp_codes WHERE email = ?', [email]);

    // Generate new OTP
    const otpCode = generateOTP();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await pool.execute(
      'INSERT INTO otp_codes (email, otp_code, expires_at) VALUES (?, ?, ?)',
      [email, otpCode, expiresAt]
    );

    // Send new OTP via Email
    const mailOptions = {
      from: process.env.SMTP_FROM,
      to: email,
      subject: 'QuantumShare - Kirim Ulang Kode Verifikasi',
      text: `Kode verifikasi baru Anda adalah: ${otpCode}. Kode ini berlaku selama 10 menit.`,
      html: `<h3>Kirim Ulang Verifikasi Akun</h3><p>Kode verifikasi baru Anda adalah: <strong>${otpCode}</strong></p><p>Kode ini berlaku selama 10 menit.</p>`
    };

    await transporter.sendMail(mailOptions);

    res.json({ success: true, message: 'New OTP code has been sent to your email.' });
  } catch (error) {
    console.error('Error resending OTP:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// 3. Login
router.post('/login', loginLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password are required.' });
    }

    // Get user
    const [users] = await pool.execute('SELECT * FROM users WHERE email = ?', [email]);
    if (users.length === 0) {
      return res.status(401).json({ success: false, error: 'Invalid credentials.' });
    }

    const user = users[0];

    if (!user.is_verified) {
      return res.status(403).json({ success: false, error: 'Account not verified. Please check your email for OTP.' });
    }

    // Verify password
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ success: false, error: 'Invalid credentials.' });
    }

    // Generate JWT
    const token = jwt.sign(
      { id: user.id, username: user.username, email: user.email },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Check if user has registered key
    const [keys] = await pool.execute('SELECT id FROM public_keys WHERE user_id = ?', [user.id]);
    const hasKey = keys.length > 0;

    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        hasKey
      }
    });
  } catch (error) {
    console.error('Error during login:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

module.exports = router;
