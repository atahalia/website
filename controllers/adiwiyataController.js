/**
 * adiwiyataController.js
 * Mengelola halaman Adiwiyata — frontend publik dan admin CRUD
 */

const db = require('../config/database');
const { createUpload } = require('../middleware/uploadSecurity');
const compressImage = require('../middleware/compressImage');
const path = require('path');
const fs = require('fs');

const uploadGaleri = createUpload('adiwiyata').single('gambar');
const uploadDokumen = require('multer')({
  storage: require('multer').diskStorage({
    destination: './uploads/adiwiyata/',
    filename: (req, file, cb) => cb(null, 'dok-' + Date.now() + path.extname(file.originalname))
  }),
  limits: { fileSize: 10 * 1024 * 1024 }
}).single('file');

// Helper ambil semua settings sebagai object
async function getSettings() {
  const [rows] = await db.query('SELECT setting_key, setting_value FROM adiwiyata_settings');
  const s = {};
  rows.forEach(r => { s[r.setting_key] = r.setting_value; });
  return s;
}

// ── FRONTEND PUBLIK ───────────────────────────────────────────────────────────
exports.publicPage = async (req, res) => {
  try {
    const settings     = await getSettings();
    const [pencapaian] = await db.query('SELECT * FROM adiwiyata_pencapaian ORDER BY urutan ASC, tahun ASC');
    const [program]    = await db.query('SELECT * FROM adiwiyata_program WHERE aktif=1 ORDER BY urutan ASC');
    const [galeri]     = await db.query('SELECT * FROM adiwiyata_galeri ORDER BY urutan ASC, created_at DESC LIMIT 24');
    const [dokumen]    = await db.query("SELECT * FROM adiwiyata_dokumen WHERE publik=1 ORDER BY created_at DESC");

    // Ambil kategori galeri unik
    const kategoriGaleri = [...new Set(galeri.map(g => g.kategori).filter(Boolean))];

    res.render('frontend/adiwiyata', {
      title: 'Adiwiyata Nasional – SMKN 1 Kras',
      settings, pencapaian, program, galeri, dokumen, kategoriGaleri
    });
  } catch (err) {
    console.error('adiwiyata publicPage error:', err);
    res.status(500).send('Terjadi kesalahan');
  }
};

// ── ADMIN: INDEX ──────────────────────────────────────────────────────────────
exports.adminIndex = async (req, res) => {
  try {
    const settings     = await getSettings();
    const [pencapaian] = await db.query('SELECT * FROM adiwiyata_pencapaian ORDER BY urutan ASC');
    const [program]    = await db.query('SELECT * FROM adiwiyata_program ORDER BY urutan ASC');
    const [galeri]     = await db.query('SELECT * FROM adiwiyata_galeri ORDER BY urutan ASC, created_at DESC');
    const [dokumen]    = await db.query('SELECT * FROM adiwiyata_dokumen ORDER BY created_at DESC');
    res.render('admin/adiwiyata/index', {
      title: 'Kelola Adiwiyata',
      user: req.session,
      settings, pencapaian, program, galeri, dokumen,
      csrfToken: req.session.csrfToken,
      success: req.query.success,
      error: req.query.error,
      tab: req.query.tab || 'info'
    });
  } catch (err) {
    console.error(err);
    res.status(500).send('Terjadi kesalahan');
  }
};

// ── ADMIN: SAVE SETTINGS ──────────────────────────────────────────────────────
exports.saveSettings = async (req, res) => {
  try {
    const keys = ['hero_title','hero_subtitle','hero_tahun','tentang','visi','misi'];
    for (const key of keys) {
      const val = req.body[key] !== undefined ? req.body[key] : '';
      await db.query(
        'INSERT INTO adiwiyata_settings (setting_key, setting_value) VALUES (?,?) ON DUPLICATE KEY UPDATE setting_value=?',
        [key, val, val]
      );
    }
    res.redirect('/admin/adiwiyata?tab=info&success=1');
  } catch (err) { console.error(err); res.status(500).send('Terjadi kesalahan'); }
};

// ── ADMIN: PENCAPAIAN ─────────────────────────────────────────────────────────
exports.pencapaianAdd = async (req, res) => {
  try {
    const { tahun, tingkat, deskripsi, icon, urutan } = req.body;
    await db.query(
      'INSERT INTO adiwiyata_pencapaian (tahun,tingkat,deskripsi,icon,urutan) VALUES (?,?,?,?,?)',
      [tahun, tingkat, deskripsi||'', icon||'fas fa-award', urutan||0]
    );
    res.redirect('/admin/adiwiyata?tab=pencapaian&success=1');
  } catch (err) { console.error(err); res.status(500).send('Terjadi kesalahan'); }
};

exports.pencapaianEdit = async (req, res) => {
  try {
    const { tahun, tingkat, deskripsi, icon, urutan } = req.body;
    await db.query(
      'UPDATE adiwiyata_pencapaian SET tahun=?,tingkat=?,deskripsi=?,icon=?,urutan=? WHERE id=?',
      [tahun, tingkat, deskripsi||'', icon||'fas fa-award', urutan||0, req.params.id]
    );
    res.redirect('/admin/adiwiyata?tab=pencapaian&success=1');
  } catch (err) { console.error(err); res.status(500).send('Terjadi kesalahan'); }
};

exports.pencapaianDelete = async (req, res) => {
  try {
    await db.query('DELETE FROM adiwiyata_pencapaian WHERE id=?', [req.params.id]);
    res.redirect('/admin/adiwiyata?tab=pencapaian&success=1');
  } catch (err) { console.error(err); res.status(500).send('Terjadi kesalahan'); }
};

// ── ADMIN: PROGRAM ────────────────────────────────────────────────────────────
exports.programAdd = async (req, res) => {
  try {
    const { nama, deskripsi, icon, warna, urutan } = req.body;
    await db.query(
      'INSERT INTO adiwiyata_program (nama,deskripsi,icon,warna,urutan) VALUES (?,?,?,?,?)',
      [nama, deskripsi||'', icon||'fas fa-leaf', warna||'#10b981', urutan||0]
    );
    res.redirect('/admin/adiwiyata?tab=program&success=1');
  } catch (err) { console.error(err); res.status(500).send('Terjadi kesalahan'); }
};

exports.programEdit = async (req, res) => {
  try {
    const { nama, deskripsi, icon, warna, urutan, aktif } = req.body;
    await db.query(
      'UPDATE adiwiyata_program SET nama=?,deskripsi=?,icon=?,warna=?,urutan=?,aktif=? WHERE id=?',
      [nama, deskripsi||'', icon||'fas fa-leaf', warna||'#10b981', urutan||0, aktif==='1'?1:0, req.params.id]
    );
    res.redirect('/admin/adiwiyata?tab=program&success=1');
  } catch (err) { console.error(err); res.status(500).send('Terjadi kesalahan'); }
};

exports.programDelete = async (req, res) => {
  try {
    await db.query('DELETE FROM adiwiyata_program WHERE id=?', [req.params.id]);
    res.redirect('/admin/adiwiyata?tab=program&success=1');
  } catch (err) { console.error(err); res.status(500).send('Terjadi kesalahan'); }
};

// ── ADMIN: GALERI ─────────────────────────────────────────────────────────────
exports.galeriUpload = (req, res) => {
  uploadGaleri(req, res, async (err) => {
    if (err) return res.redirect('/admin/adiwiyata?tab=galeri&error=' + encodeURIComponent(err.message));
    await compressImage(req, res, () => {});
    try {
      if (!req.file) return res.redirect('/admin/adiwiyata?tab=galeri&error=File+tidak+ditemukan');
      const { judul, kategori, urutan } = req.body;
      await db.query(
        'INSERT INTO adiwiyata_galeri (judul,gambar,kategori,urutan) VALUES (?,?,?,?)',
        [judul||'', req.file.filename, kategori||'Umum', urutan||0]
      );
      res.redirect('/admin/adiwiyata?tab=galeri&success=1');
    } catch (e) { console.error(e); res.status(500).send('Terjadi kesalahan'); }
  });
};

exports.galeriDelete = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT gambar FROM adiwiyata_galeri WHERE id=?', [req.params.id]);
    if (rows.length && rows[0].gambar) {
      const fp = path.join('./uploads', rows[0].gambar);
      if (fs.existsSync(fp)) fs.unlinkSync(fp);
    }
    await db.query('DELETE FROM adiwiyata_galeri WHERE id=?', [req.params.id]);
    res.redirect('/admin/adiwiyata?tab=galeri&success=1');
  } catch (err) { console.error(err); res.status(500).send('Terjadi kesalahan'); }
};

// ── ADMIN: DOKUMEN ────────────────────────────────────────────────────────────
exports.dokumenUpload = (req, res) => {
  // Pastikan folder ada
  if (!fs.existsSync('./uploads/adiwiyata')) fs.mkdirSync('./uploads/adiwiyata', { recursive: true });
  uploadDokumen(req, res, async (err) => {
    if (err) return res.redirect('/admin/adiwiyata?tab=dokumen&error=' + encodeURIComponent(err.message));
    try {
      const { nama, deskripsi, tipe, tahun, publik } = req.body;
      const file = req.file ? 'adiwiyata/' + req.file.filename : null;
      await db.query(
        'INSERT INTO adiwiyata_dokumen (nama,deskripsi,file,tipe,tahun,publik) VALUES (?,?,?,?,?,?)',
        [nama, deskripsi||'', file, tipe||'Lainnya', tahun||'', publik==='1'?1:0]
      );
      res.redirect('/admin/adiwiyata?tab=dokumen&success=1');
    } catch (e) { console.error(e); res.status(500).send('Terjadi kesalahan'); }
  });
};

exports.dokumenDelete = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT file FROM adiwiyata_dokumen WHERE id=?', [req.params.id]);
    if (rows.length && rows[0].file) {
      const fp = path.join('./uploads', rows[0].file);
      if (fs.existsSync(fp)) fs.unlinkSync(fp);
    }
    await db.query('DELETE FROM adiwiyata_dokumen WHERE id=?', [req.params.id]);
    res.redirect('/admin/adiwiyata?tab=dokumen&success=1');
  } catch (err) { console.error(err); res.status(500).send('Terjadi kesalahan'); }
};
