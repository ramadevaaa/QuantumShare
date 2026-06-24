import { ml_kem768 } from '@noble/post-quantum/ml-kem';

// Base64 Helpers
export function arrayBufferToBase64(buffer) {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function base64ToArrayBuffer(base64) {
  const binary_string = atob(base64);
  const len = binary_string.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary_string.charCodeAt(i);
  }
  return bytes.buffer;
}

// Format the private key cleanly
export function formatPrivateKey(username, secretKeyBytes) {
  const b64 = arrayBufferToBase64(secretKeyBytes);
  const date = new Date().toISOString();
  return `-----BEGIN QUANTUMSHARE PRIVATE KEY-----
Username: ${username}
Created: ${date}

${b64}
-----END QUANTUMSHARE PRIVATE KEY-----`;
}

// Parse the private key from formatted text
export function parsePrivateKey(text) {
  const match = text.match(/-----BEGIN QUANTUMSHARE PRIVATE KEY-----\s+Username: (.*?)\s+Created: (.*?)\s+(.*?)\s+-----END QUANTUMSHARE PRIVATE KEY-----/s);
  if (!match) throw new Error("Invalid private key file format.");
  const [, username, created, b64] = match;
  const secretKeyBytes = new Uint8Array(base64ToArrayBuffer(b64.replace(/\s/g, '')));
  return { username, created, secretKeyBytes };
}

// Generate ML-KEM Keypair
export function generateQuantumKeyPair() {
  const keyPair = ml_kem768.keygen();
  return {
    publicKey: keyPair.publicKey, // Uint8Array
    secretKey: keyPair.secretKey  // Uint8Array
  };
}

// Encrypt File (Sender Mode)
export async function encryptFileForRecipient(file, recipientPublicKeyBase64) {
  // 1. Parse recipient public key
  const recipientPk = new Uint8Array(base64ToArrayBuffer(recipientPublicKeyBase64));

  // 2. Encapsulate AES key
  const { cipherText, sharedSecret } = ml_kem768.encapsulate(recipientPk);

  // 3. Import sharedSecret as AES-GCM CryptoKey
  const cryptoKey = await window.crypto.subtle.importKey(
    "raw",
    sharedSecret,
    { name: "AES-GCM" },
    false,
    ["encrypt"]
  );

  // 4. Encrypt File
  const fileBuffer = await file.arrayBuffer();
  const iv = window.crypto.getRandomValues(new Uint8Array(12));

  const encryptedBuffer = await window.crypto.subtle.encrypt(
    { name: "AES-GCM", iv: iv },
    cryptoKey,
    fileBuffer
  );

  // 5. Prepend IV to ciphertext
  const combinedBuffer = new Uint8Array(iv.length + encryptedBuffer.byteLength);
  combinedBuffer.set(iv, 0);
  combinedBuffer.set(new Uint8Array(encryptedBuffer), iv.length);

  const encryptedBlob = new Blob([combinedBuffer], { type: "application/octet-stream" });
  const mlkemCiphertextKey = arrayBufferToBase64(cipherText);

  return {
    encryptedBlob,
    mlkemCiphertextKey
  };
}

// Decrypt File (Receiver Mode)
export async function decryptFileFromSender(encryptedArrayBuffer, mlkemCiphertextKeyBase64, privateKeyText) {
  // 1. Parse private key
  const { secretKeyBytes } = parsePrivateKey(privateKeyText);

  // 2. Parse ciphertext key
  const ciphertextBytes = new Uint8Array(base64ToArrayBuffer(mlkemCiphertextKeyBase64));

  // 3. Decapsulate to get sharedSecret
  const sharedSecret = ml_kem768.decapsulate(ciphertextBytes, secretKeyBytes);

  // 4. Import sharedSecret as AES-GCM CryptoKey
  const cryptoKey = await window.crypto.subtle.importKey(
    "raw",
    sharedSecret,
    { name: "AES-GCM" },
    false,
    ["decrypt"]
  );

  // 5. Decrypt File
  const combinedBuffer = new Uint8Array(encryptedArrayBuffer);
  const iv = combinedBuffer.slice(0, 12);
  const encryptedContent = combinedBuffer.slice(12);

  const decryptedBuffer = await window.crypto.subtle.decrypt(
    { name: "AES-GCM", iv: iv },
    cryptoKey,
    encryptedContent
  );

  return new Blob([decryptedBuffer]);
}
