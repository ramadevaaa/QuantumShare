const { ml_kem768 } = require('@noble/post-quantum/ml-kem');

try {
  console.log('Generating keypair...');
  const keyPair = ml_kem768.keygen();
  console.log('PublicKey length:', keyPair.publicKey.length);
  console.log('SecretKey length:', keyPair.secretKey.length);

  console.log('Encapsulating...');
  const res = ml_kem768.encapsulate(keyPair.publicKey);
  console.log('Encapsulation result keys:', Object.keys(res));
  console.log('Ciphertext length:', res.ciphertext.length);
  console.log('SharedSecret length:', res.sharedSecret.length);
  
} catch (err) {
  console.error('Error:', err);
}
