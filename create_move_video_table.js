const db = require('./config/database');
db.query(`
  CREATE TABLE IF NOT EXISTS move_video (
    id INT AUTO_INCREMENT PRIMARY KEY,
    judul VARCHAR(300) NOT NULL,
    url_youtube VARCHAR(500) NOT NULL,
    deskripsi TEXT,
    urutan INT DEFAULT 0,
    status ENUM('aktif','nonaktif') DEFAULT 'aktif',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )
`).then(() => {
  console.log('OK: tabel move_video berhasil dibuat');
  process.exit(0);
}).catch(e => {
  console.error('ERROR:', e.message);
  process.exit(1);
});
