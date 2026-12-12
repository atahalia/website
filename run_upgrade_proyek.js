const db = require('./config/database');

async function run() {
  try {
    console.log('Menjalankan migrasi upgrade move_proyek...');

    await db.query(`
      ALTER TABLE \`move_proyek\`
        ADD COLUMN IF NOT EXISTS \`tanggal_pelaksanaan\` DATE NULL AFTER \`tahun\`,
        ADD COLUMN IF NOT EXISTS \`jumlah_siswa\`    INT(11) DEFAULT NULL AFTER \`tanggal_pelaksanaan\`,
        ADD COLUMN IF NOT EXISTS \`jumlah_item\`     VARCHAR(100) DEFAULT NULL AFTER \`jumlah_siswa\`,
        ADD COLUMN IF NOT EXISTS \`satuan_item\`     VARCHAR(50)  DEFAULT 'Unit' AFTER \`jumlah_item\`,
        ADD COLUMN IF NOT EXISTS \`nama_pelanggan\`  VARCHAR(255) DEFAULT NULL AFTER \`satuan_item\`,
        ADD COLUMN IF NOT EXISTS \`kategori_pelanggan\` ENUM('Sekolah','Masjid/Mushola','Kantor/Instansi','UMKM','Rumah Tangga','Organisasi','Lainnya') DEFAULT 'Lainnya' AFTER \`nama_pelanggan\`,
        ADD COLUMN IF NOT EXISTS \`link_maps\`       VARCHAR(500) DEFAULT NULL AFTER \`kategori_pelanggan\`,
        ADD COLUMN IF NOT EXISTS \`link_publikasi\`  VARCHAR(500) DEFAULT NULL AFTER \`link_maps\`
    `);
    console.log('OK: kolom tanggal_pelaksanaan, jumlah_siswa, jumlah_item, satuan_item, nama_pelanggan, kategori_pelanggan, link_maps, link_publikasi ditambahkan.');

    // Cek kolom link sosmed (dari migrasi lebih baru)
    await db.query(`ALTER TABLE \`move_proyek\` ADD COLUMN IF NOT EXISTS \`link_tiktok\`   VARCHAR(500) DEFAULT NULL`);
    await db.query(`ALTER TABLE \`move_proyek\` ADD COLUMN IF NOT EXISTS \`link_youtube\`  VARCHAR(500) DEFAULT NULL`);
    await db.query(`ALTER TABLE \`move_proyek\` ADD COLUMN IF NOT EXISTS \`link_facebook\` VARCHAR(500) DEFAULT NULL`);
    await db.query(`ALTER TABLE \`move_proyek\` ADD COLUMN IF NOT EXISTS \`link_twitter\`  VARCHAR(500) DEFAULT NULL`);
    await db.query(`ALTER TABLE \`move_proyek\` ADD COLUMN IF NOT EXISTS \`link_threads\`  VARCHAR(500) DEFAULT NULL`);
    console.log('OK: kolom link sosmed ditambahkan.');

    // Verifikasi
    const [cols] = await db.query('DESCRIBE move_proyek');
    console.log('\nKolom tabel move_proyek saat ini:');
    cols.forEach(c => console.log(' -', c.Field, c.Type));

    console.log('\nMigrasi selesai!');
    process.exit(0);
  } catch (err) {
    console.error('ERROR:', err.message);
    process.exit(1);
  }
}

run();
