const { spawn } = require('child_process');
const path = require('path');

async function runTest() {
  console.log('Starting test server on port 5007...');
  
  const serverPath = path.join(__dirname, '../backend/server.js');
  const env = { ...process.env, PORT: '5007' };
  
  const server = spawn('node', [serverPath], { env });
  
  let serverOutput = '';
  server.stdout.on('data', (data) => {
    const text = data.toString();
    serverOutput += text;
    console.log('[Server STDOUT]', text.trim());
  });
  
  server.stderr.on('data', (data) => {
    console.error('[Server STDERR]', data.toString().trim());
  });
  
  // Wait 2 seconds for server to start
  await new Promise(r => setTimeout(r, 2000));
  
  try {
    const baseUrl = 'http://localhost:5007/api';
    const uniqueSuffix = Date.now();
    const username = `testuser_${uniqueSuffix}`;
    const email = `test_${uniqueSuffix}@example.com`;
    const password = 'Password123!';
    
    console.log(`Registering user ${username}...`);
    let res = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email, password })
    });
    let data = await res.json();
    console.log('Register response:', data);
    
    // Get OTP from db
    const pool = require('../backend/db');
    const [otps] = await pool.execute('SELECT otp_code FROM otp_codes WHERE email = ?', [email]);
    if (otps.length === 0) throw new Error('OTP not found in DB');
    const otpCode = otps[0].otp_code;
    console.log(`Found OTP code in DB: ${otpCode}. Verifying...`);
    
    res = await fetch(`${baseUrl}/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, otpCode })
    });
    data = await res.json();
    console.log('Verify OTP response:', data);
    
    console.log('Logging in...');
    res = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    data = await res.json();
    console.log('Login response:', data);
    const token = data.token;
    
    console.log('Registering public key...');
    res = await fetch(`${baseUrl}/keys`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ publicKeyBytes: 'dummy_pub_key_base64_string' })
    });
    data = await res.json();
    console.log('Register key response:', data);
    
    console.log('Performing upload...');
    const formData = new FormData();
    formData.append('mlkemCiphertextKey', 'dummy_ciphertext_key');
    formData.append('originalFileName', 'test.txt');
    formData.append('mimeType', 'text/plain');
    formData.append('receiverUsername', username);
    
    // Add dummy file content
    const blob = new Blob(['hello world'], { type: 'text/plain' });
    formData.append('file', blob, 'test.txt');
    
    res = await fetch(`${baseUrl}/shares`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`
      },
      body: formData
    });
    
    console.log('Upload status:', res.status);
    const textResponse = await res.text();
    console.log('Upload text response:', textResponse);
    
  } catch (err) {
    console.error('Error during test:', err);
  } finally {
    console.log('Stopping server...');
    server.kill();
    // Exit pool
    const pool = require('../backend/db');
    await pool.end();
    process.exit(0);
  }
}

runTest();
