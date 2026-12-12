-- Tambah kolom SDMS ke tabel siswa
ALTER TABLE `siswa`
  ADD COLUMN IF NOT EXISTS `nisn`           VARCHAR(20)  DEFAULT NULL AFTER `nis`,
  ADD COLUMN IF NOT EXISTS `jenis_kelamin`  ENUM('L','P') DEFAULT NULL AFTER `nama`,
  ADD COLUMN IF NOT EXISTS `tanggal_lahir`  DATE          DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS `tempat_lahir`   VARCHAR(100)  DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS `tahun_masuk`    YEAR          DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS `no_hp`          VARCHAR(20)   DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS `alamat`         TEXT          DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS `sdms_id`        VARCHAR(50)   DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS `sdms_synced_at` DATETIME      DEFAULT NULL;

SELECT 'Migrasi kolom SDMS pada tabel siswa selesai!' AS hasil;
