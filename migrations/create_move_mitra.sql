CREATE TABLE IF NOT EXISTS move_mitra (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(200) NOT NULL,
  deskripsi TEXT,
  url_website VARCHAR(500),
  logo VARCHAR(255),
  urutan INT DEFAULT 0,
  status ENUM('aktif','nonaktif') DEFAULT 'aktif',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
-- Seed Light Community
INSERT INTO move_mitra (nama, deskripsi, url_website, urutan) VALUES
('Light Community', 'Komunitas yang menjalankan program MOVE di Paringin, berbagi visi pengabdian masyarakat berbasis pendidikan vokasi.', 'https://lc21.percayalistrikparingin.com/community-service/', 1);
