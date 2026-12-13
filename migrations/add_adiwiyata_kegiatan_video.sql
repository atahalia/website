-- Tambah tabel kegiatan dan video adiwiyata

CREATE TABLE IF NOT EXISTS `adiwiyata_kegiatan` (
  `id`          INT(11) NOT NULL AUTO_INCREMENT,
  `judul`       VARCHAR(200) NOT NULL,
  `deskripsi`   TEXT,
  `tanggal`     DATE,
  `lokasi`      VARCHAR(200),
  `kategori`    VARCHAR(100) DEFAULT 'Umum',
  `gambar`      VARCHAR(255),
  `urutan`      INT(11) DEFAULT 0,
  `created_at`  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `adiwiyata_video` (
  `id`          INT(11) NOT NULL AUTO_INCREMENT,
  `judul`       VARCHAR(200) NOT NULL,
  `url_youtube` VARCHAR(500) NOT NULL,
  `deskripsi`   TEXT,
  `urutan`      INT(11) DEFAULT 0,
  `aktif`       TINYINT(1) DEFAULT 1,
  `created_at`  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Data contoh video
INSERT IGNORE INTO `adiwiyata_video` (`judul`, `url_youtube`, `deskripsi`, `urutan`) VALUES
('Program Adiwiyata SMKN 1 Kras', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'Video dokumentasi program Adiwiyata SMKN 1 Kras', 1);

SELECT 'Tabel kegiatan dan video adiwiyata berhasil dibuat!' AS hasil;
