-- ============================================================
-- Tabel untuk modul Adiwiyata SMKN 1 Kras
-- ============================================================

CREATE TABLE IF NOT EXISTS `adiwiyata_settings` (
  `id`              INT(11) NOT NULL AUTO_INCREMENT,
  `setting_key`     VARCHAR(100) NOT NULL UNIQUE,
  `setting_value`   TEXT,
  `updated_at`      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Data awal settings
INSERT IGNORE INTO `adiwiyata_settings` (`setting_key`, `setting_value`) VALUES
('hero_title',      'Sekolah Adiwiyata Nasional'),
('hero_subtitle',   'SMK Negeri 1 Kras meraih penghargaan Adiwiyata Nasional sebagai wujud komitmen nyata dalam pelestarian lingkungan hidup.'),
('hero_tahun',      '2024'),
('tentang',         'Program Adiwiyata adalah program nasional yang bertujuan untuk mewujudkan sekolah yang peduli dan berbudaya lingkungan. SMKN 1 Kras berhasil meraih predikat Adiwiyata Nasional sebagai bukti nyata komitmen seluruh warga sekolah dalam menjaga dan melestarikan lingkungan hidup.'),
('visi',            'Menjadi sekolah berwawasan lingkungan yang berkelanjutan, membentuk generasi muda yang peduli dan bertanggung jawab terhadap kelestarian alam.'),
('misi',            '1. Mengintegrasikan pendidikan lingkungan dalam setiap mata pelajaran\n2. Mengembangkan budaya sekolah yang ramah lingkungan\n3. Melaksanakan pengelolaan sarana dan prasarana ramah lingkungan\n4. Memberdayakan peserta didik sebagai agen perubahan lingkungan');

CREATE TABLE IF NOT EXISTS `adiwiyata_pencapaian` (
  `id`          INT(11) NOT NULL AUTO_INCREMENT,
  `tahun`       VARCHAR(10) NOT NULL,
  `tingkat`     ENUM('Sekolah','Kabupaten/Kota','Provinsi','Nasional','Mandiri') NOT NULL,
  `deskripsi`   TEXT,
  `icon`        VARCHAR(50) DEFAULT 'fas fa-award',
  `urutan`      INT(11) DEFAULT 0,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT IGNORE INTO `adiwiyata_pencapaian` (`tahun`,`tingkat`,`deskripsi`,`icon`,`urutan`) VALUES
('2020','Kabupaten/Kota','Meraih predikat Adiwiyata tingkat Kabupaten Kediri','fas fa-medal',1),
('2022','Provinsi','Meraih predikat Adiwiyata tingkat Provinsi Jawa Timur','fas fa-trophy',2),
('2024','Nasional','Meraih penghargaan Adiwiyata Nasional dari Kementerian Lingkungan Hidup','fas fa-award',3);

CREATE TABLE IF NOT EXISTS `adiwiyata_program` (
  `id`          INT(11) NOT NULL AUTO_INCREMENT,
  `nama`        VARCHAR(200) NOT NULL,
  `deskripsi`   TEXT,
  `icon`        VARCHAR(50) DEFAULT 'fas fa-leaf',
  `warna`       VARCHAR(20) DEFAULT '#10b981',
  `urutan`      INT(11) DEFAULT 0,
  `aktif`       TINYINT(1) DEFAULT 1,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT IGNORE INTO `adiwiyata_program` (`nama`,`deskripsi`,`icon`,`warna`,`urutan`) VALUES
('Bank Sampah','Pengelolaan sampah terpadu dengan sistem bank sampah sekolah yang melibatkan seluruh warga sekolah.','fas fa-recycle','#10b981',1),
('Green House','Rumah kaca untuk pembibitan tanaman hias dan sayuran organik yang dikelola siswa.','fas fa-seedling','#059669',2),
('Komposting','Pengolahan sampah organik menjadi pupuk kompos yang digunakan untuk pertamanan sekolah.','fas fa-leaf','#065f46',3),
('Panel Surya','Pemanfaatan energi terbarukan melalui instalasi panel surya untuk operasional sekolah.','fas fa-solar-panel','#f59e0b',4),
('Taman Edukasi','Taman sekolah yang dirancang sebagai media pembelajaran lingkungan hidup.','fas fa-tree','#84cc16',5),
('Hemat Energi','Program hemat energi listrik dan air di seluruh area sekolah.','fas fa-bolt','#06b6d4',6);

CREATE TABLE IF NOT EXISTS `adiwiyata_galeri` (
  `id`          INT(11) NOT NULL AUTO_INCREMENT,
  `judul`       VARCHAR(200),
  `gambar`      VARCHAR(255) NOT NULL,
  `kategori`    VARCHAR(100) DEFAULT 'Umum',
  `urutan`      INT(11) DEFAULT 0,
  `created_at`  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `adiwiyata_dokumen` (
  `id`          INT(11) NOT NULL AUTO_INCREMENT,
  `nama`        VARCHAR(200) NOT NULL,
  `deskripsi`   TEXT,
  `file`        VARCHAR(255),
  `tipe`        ENUM('SK','Sertifikat','Laporan','Foto','Lainnya') DEFAULT 'Lainnya',
  `tahun`       VARCHAR(10),
  `publik`      TINYINT(1) DEFAULT 1,
  `created_at`  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

SELECT 'Tabel Adiwiyata berhasil dibuat!' AS hasil;
