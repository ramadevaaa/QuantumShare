const pool = require('c:/Users/ramad/Documents/TUGAS SMT 4/KEAMANAN INFORMASI/QuantumShare/backend/db.js');
(async () => {
  try {
    const [keys] = await pool.execute('SELECT * FROM public_keys');
    console.log('KEYS:', keys);
    const [shares] = await pool.execute('SELECT * FROM shared_files');
    console.log('SHARES:', shares);
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
})();
