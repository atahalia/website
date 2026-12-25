/**
 * moveAdminController.js
 * Manajemen program MOVE (Melayani Komunitas Via Edukasi) di panel admin.
 *
 * Route yang ditangani:
 *  GET  /admin/move                    → index daftar program
 *  GET  /admin/move/:id/edit           → form edit program
 *  POST /admin/move/:id/edit           → simpan perubahan program
 *  GET  /admin/move/:id/layanan        → kelola layanan
 *  POST /admin/move/:id/layanan/add    → tambah layanan
 *  POST /admin/move/layanan/:lid/edit  → edit layanan
 *  POST /admin/move/layanan/:lid/delete→ hapus layanan
 *  GET  /admin/move/:id/sosmed         → form sosmed
 *  POST /admin/move/:id/sosmed         → simpan sosmed
 *  GET  /admin/move/:id/galeri         → kelola galeri
 *  POST /admin/move/:id/galeri/upload  → upload foto galeri
 *  POST /admin/move/galeri/:gid/delete → hapus foto galeri
 *  GET  /admin/move/:id/pengelola      → kelola pengelola
 *  POST /admin/move/:id/pengelola/add  → tambah pengelola
 *  POST /admin/move/pengelola/:pid/delete → hapus pengelola
 */

const db = require('../config/database');
const cache = require('../utils/cache');
const { createUpload } = require('../middleware/uploadSecurity');
const compressImage = require('../middleware/compressImage');

const uploadGaleri    = createUpload('move-galeri').single('gambar');
const uploadPengelola = createUpload('move-pengelola').single('foto');
const uploadPembahasan = createUpload('move-pembahasan').single('gambar');

// Invalidate semua cache MOVE
const clearMoveCache = () => {
  cache.delByPrefix('move_');
};

// ── Helper: ambil program by id (dengan validasi) ─────────────────────────────
async function getProgram(id) {
  const [rows] = await db.query('SELECT * FROM move_program WHERE id = ?', [id]);
  return rows[0] || null;
}

// Helper: ambil csrfToken dari req (di-inject oleh csrfMiddleware)
function csrf(req) {
  return req.csrfToken ? req.csrfToken() : (req.session.csrfToken || '');
}
// ── INDEX ─────────────────────────────────────────────────────────────────────
exports.index = async (req, res) => {
  try {
    const [programs] = await db.query(`
      SELECT p.*,
        (SELECT COUNT(*) FROM move_layanan WHERE program_id = p.id) as jml_layanan,
        (SELECT COUNT(*) FROM move_galeri  WHERE program_id = p.id) as jml_galeri,
        (SELECT COUNT(*) FROM move_pengelola WHERE program_id = p.id) as jml_pengelola,
        (SELECT COUNT(*) FROM move_proyek WHERE program_id = p.id AND status='published') as jml_proyek,
        (SELECT COUNT(*) FROM move_berita WHERE program_id = p.id AND status='published') as jml_berita,
        (SELECT COUNT(*) FROM move_pelanggan WHERE program_id = p.id) as jml_pelanggan
      FROM move_program p ORDER BY p.urutan ASC, p.id ASC
    `);
    res.render('admin/move/index', {
      title: 'Kelola Program MOVE',
      user: req.session,
      programs,
      success: req.query.success,
      error: req.query.error
    });
  } catch (err) {
    console.error('MOVE index error:', err);
    res.status(500).send('Terjadi kesalahan');
  }
};

// ── EDIT PROGRAM (info utama) ─────────────────────────────────────────────────
exports.editPage = async (req, res) => {
  try {
    const program = await getProgram(req.params.id);
    if (!program) return res.redirect('/admin/move?error=Program+tidak+ditemukan');
    res.render('admin/move/edit', {
      title: 'Edit Program MOVE – ' + program.nama,
      user: req.session,
      program,
      csrfToken: req.session.csrfToken,
      success: req.query.success,
      error: req.query.error,
      activeTab: req.query.tab || 'info'
    });
  } catch (err) {
    console.error(err);
    res.status(500).send('Terjadi kesalahan');
  }
};

exports.editSave = async (req, res) => {
  try {
    const id = req.params.id;
    const {
      nama, deskripsi_singkat, hero_title, hero_sub,
      hero_card_title, hero_card_desc,
      icon, gradient, warna1, warna2, warna_light,
      kontak_wa,
      stat_penerima, stat_layanan, stat_relawan,
      urutan, status
    } = req.body;

    await db.query(`
      UPDATE move_program SET
        nama=?, deskripsi_singkat=?, hero_title=?, hero_sub=?,
        hero_card_title=?, hero_card_desc=?,
        icon=?, gradient=?, warna1=?, warna2=?, warna_light=?,
        kontak_wa=?,
        stat_penerima=?, stat_layanan=?, stat_relawan=?,
        urutan=?, status=?
      WHERE id=?`,
      [nama, deskripsi_singkat, hero_title, hero_sub,
       hero_card_title, hero_card_desc,
       icon, gradient, warna1, warna2, warna_light,
       kontak_wa || '',
       stat_penerima || '0', stat_layanan || '0', stat_relawan || '0',
       urutan || 0, status || 'aktif',
       id]
    );
    clearMoveCache();
    res.redirect(`/admin/move/${id}/edit?tab=info&success=1`);
  } catch (err) {
    console.error(err);
    res.status(500).send('Terjadi kesalahan');
  }
};

// ── LAYANAN ───────────────────────────────────────────────────────────────────
exports.layananPage = async (req, res) => {
  try {
    const program = await getProgram(req.params.id);
    if (!program) return res.redirect('/admin/move');
    const [layanan] = await db.query(
      'SELECT * FROM move_layanan WHERE program_id = ? ORDER BY urutan ASC, id ASC',
      [program.id]
    );
    res.render('admin/move/layanan', {
      title: 'Layanan – ' + program.nama,
      user: req.session,
      program, layanan,
      csrfToken: req.session.csrfToken,
      success: req.query.success,
      error: req.query.error
    });
  } catch (err) {
    console.error(err);
    res.status(500).send('Terjadi kesalahan');
  }
};

exports.layananAdd = async (req, res) => {
  try {
    const { icon, nama, deskripsi, urutan } = req.body;
    const pid = req.params.id;
    await db.query(
      'INSERT INTO move_layanan (program_id, icon, nama, deskripsi, urutan) VALUES (?,?,?,?,?)',
      [pid, icon || 'fas fa-star', nama, deskripsi || '', urutan || 0]
    );
    clearMoveCache();
    res.redirect(`/admin/move/${pid}/layanan?success=1`);
  } catch (err) {
    console.error(err);
    res.status(500).send('Terjadi kesalahan');
  }
};

exports.layananEdit = async (req, res) => {
  try {
    const { icon, nama, deskripsi, urutan } = req.body;
    const lid = req.params.lid;
    const [rows] = await db.query('SELECT program_id FROM move_layanan WHERE id=?', [lid]);
    if (!rows.length) return res.redirect('/admin/move');
    await db.query(
      'UPDATE move_layanan SET icon=?, nama=?, deskripsi=?, urutan=? WHERE id=?',
      [icon || 'fas fa-star', nama, deskripsi || '', urutan || 0, lid]
    );
    clearMoveCache();
    res.redirect(`/admin/move/${rows[0].program_id}/layanan?success=1`);
  } catch (err) {
    console.error(err);
    res.status(500).send('Terjadi kesalahan');
  }
};

exports.layananDelete = async (req, res) => {
  try {
    const lid = req.params.lid;
    const [rows] = await db.query('SELECT program_id FROM move_layanan WHERE id=?', [lid]);
    if (!rows.length) return res.redirect('/admin/move');
    await db.query('DELETE FROM move_layanan WHERE id=?', [lid]);
    clearMoveCache();
    res.redirect(`/admin/move/${rows[0].program_id}/layanan?success=1`);
  } catch (err) {
    console.error(err);
    res.status(500).send('Terjadi kesalahan');
  }
};

// ── SOSMED ────────────────────────────────────────────────────────────────────
exports.sosmedPage = async (req, res) => {
  try {
    const program = await getProgram(req.params.id);
    if (!program) return res.redirect('/admin/move');
    const [rows] = await db.query(
      'SELECT * FROM move_sosmed WHERE program_id = ?', [program.id]
    );
    const sosmed = rows[0] || { instagram:'', tiktok:'', youtube:'', facebook:'', whatsapp:'', embed:'' };
    res.render('admin/move/sosmed', {
      title: 'Media Sosial – ' + program.nama,
      user: req.session,
      program, sosmed,
      csrfToken: req.session.csrfToken,
      success: req.query.success,
      error: req.query.error
    });
  } catch (err) {
    console.error(err);
    res.status(500).send('Terjadi kesalahan');
  }
};

exports.sosmedSave = async (req, res) => {
  try {
    const pid = req.params.id;
    const { instagram, tiktok, youtube, facebook, whatsapp, embed } = req.body;
    await db.query(`
      INSERT INTO move_sosmed (program_id, instagram, tiktok, youtube, facebook, whatsapp, embed)
      VALUES (?,?,?,?,?,?,?)
      ON DUPLICATE KEY UPDATE
        instagram=VALUES(instagram), tiktok=VALUES(tiktok), youtube=VALUES(youtube),
        facebook=VALUES(facebook), whatsapp=VALUES(whatsapp), embed=VALUES(embed)`,
      [pid, instagram||'', tiktok||'', youtube||'', facebook||'', whatsapp||'', embed||'']
    );
    clearMoveCache();
    res.redirect(`/admin/move/${pid}/sosmed?success=1`);
  } catch (err) {
    console.error(err);
    res.status(500).send('Terjadi kesalahan');
  }
};

// ── GALERI ────────────────────────────────────────────────────────────────────
exports.galeriPage = async (req, res) => {
  try {
    const program = await getProgram(req.params.id);
    if (!program) return res.redirect('/admin/move');
    const [galeri] = await db.query(
      'SELECT * FROM move_galeri WHERE program_id = ? ORDER BY created_at DESC',
      [program.id]
    );
    res.render('admin/move/galeri', {
      title: 'Galeri – ' + program.nama,
      user: req.session,
      program, galeri,
      csrfToken: req.session.csrfToken,
      success: req.query.success,
      error: req.query.error
    });
  } catch (err) {
    console.error(err);
    res.status(500).send('Terjadi kesalahan');
  }
};

exports.galeriUpload = (req, res) => {
  const pid = req.params.id;
  uploadGaleri(req, res, async (err) => {
    if (err) return res.redirect(`/admin/move/${pid}/galeri?error=${encodeURIComponent(err.message)}`);
    await compressImage(req, res, () => {});
    try {
      if (!req.file) return res.redirect(`/admin/move/${pid}/galeri?error=File+tidak+ditemukan`);
      const { judul } = req.body;
      await db.query(
        'INSERT INTO move_galeri (program_id, gambar, judul) VALUES (?,?,?)',
        [pid, req.file.filename, judul || '']
      );
      clearMoveCache();
      res.redirect(`/admin/move/${pid}/galeri?success=1`);
    } catch (e) {
      console.error(e);
      res.status(500).send('Terjadi kesalahan');
    }
  });
};

exports.galeriDelete = async (req, res) => {
  try {
    const gid = req.params.gid;
    const [rows] = await db.query('SELECT program_id FROM move_galeri WHERE id=?', [gid]);
    if (!rows.length) return res.redirect('/admin/move');
    await db.query('DELETE FROM move_galeri WHERE id=?', [gid]);
    clearMoveCache();
    res.redirect(`/admin/move/${rows[0].program_id}/galeri?success=1`);
  } catch (err) {
    console.error(err);
    res.status(500).send('Terjadi kesalahan');
  }
};

// ── PENGELOLA ─────────────────────────────────────────────────────────────────
exports.pengelolaPage = async (req, res) => {
  try {
    const program = await getProgram(req.params.id);
    if (!program) return res.redirect('/admin/move');
    const [pengelola] = await db.query(
      'SELECT * FROM move_pengelola WHERE program_id = ? ORDER BY urutan ASC, id ASC',
      [program.id]
    );
    res.render('admin/move/pengelola', {
      title: 'Tim Pengelola – ' + program.nama,
      user: req.session,
      program, pengelola,
      csrfToken: req.session.csrfToken,
      success: req.query.success,
      error: req.query.error
    });
  } catch (err) {
    console.error(err);
    res.status(500).send('Terjadi kesalahan');
  }
};

exports.pengelolaAdd = (req, res) => {
  const pid = req.params.id;
  uploadPengelola(req, res, async (err) => {
    if (err) return res.redirect(`/admin/move/${pid}/pengelola?error=${encodeURIComponent(err.message)}`);
    await compressImage(req, res, () => {});
    try {
      const { nama, jabatan, urutan } = req.body;
      const foto = req.file ? req.file.filename : null;
      await db.query(
        'INSERT INTO move_pengelola (program_id, nama, jabatan, foto, urutan) VALUES (?,?,?,?,?)',
        [pid, nama, jabatan || '', foto, urutan || 0]
      );
      clearMoveCache();
      res.redirect(`/admin/move/${pid}/pengelola?success=1`);
    } catch (e) {
      console.error(e);
      res.status(500).send('Terjadi kesalahan');
    }
  });
};

exports.pengelolaEdit = (req, res) => {
  const { pid } = req.params;
  uploadPengelola(req, res, async (err) => {
    if (err) return res.redirect(`/admin/move/pengelola/${pid}/edit?error=${encodeURIComponent(err.message)}`);
    await compressImage(req, res, () => {});
    try {
      const { nama, jabatan, urutan } = req.body;
      // Ambil program_id untuk redirect
      const [rows] = await db.query('SELECT program_id FROM move_pengelola WHERE id=?', [pid]);
      if (!rows.length) return res.redirect('/admin/move');
      const programId = rows[0].program_id;

      if (req.file) {
        // Ada foto baru — update dengan foto baru
        await db.query(
          'UPDATE move_pengelola SET nama=?, jabatan=?, urutan=?, foto=? WHERE id=?',
          [nama, jabatan || '', urutan || 0, req.file.filename, pid]
        );
      } else {
        // Tidak ada foto baru — jaga foto lama
        await db.query(
          'UPDATE move_pengelola SET nama=?, jabatan=?, urutan=? WHERE id=?',
          [nama, jabatan || '', urutan || 0, pid]
        );
      }
      clearMoveCache();
      res.redirect(`/admin/move/${programId}/pengelola?success=1`);
    } catch (e) {
      console.error(e);
      res.status(500).send('Terjadi kesalahan');
    }
  });
};

exports.pengelolaDelete = async (req, res) => {
  try {
    const pid2 = req.params.pid;
    const [rows] = await db.query('SELECT program_id FROM move_pengelola WHERE id=?', [pid2]);
    if (!rows.length) return res.redirect('/admin/move');
    await db.query('DELETE FROM move_pengelola WHERE id=?', [pid2]);
    clearMoveCache();
    res.redirect(`/admin/move/${rows[0].program_id}/pengelola?success=1`);
  } catch (err) {
    console.error(err);
    res.status(500).send('Terjadi kesalahan');
  }
};

// ── TENTANG MOVE ──────────────────────────────────────────────────────────────

const MOVE_TENTANG_KEYS = [
  'move_hero_tagline', 'move_hero_deskripsi', 'move_hero_tombol',
  'move_logo',
  'move_tentang_p1', 'move_tentang_p2',
  'move_visi', 'move_misi',
  'move_step1_judul', 'move_step1_desc',
  'move_step2_judul', 'move_step2_desc',
  'move_step3_judul', 'move_step3_desc',
  'move_step4_judul', 'move_step4_desc',
  'move_video_1', 'move_video_2', 'move_video_3', 'move_video_4', 'move_video_5',
  'move_pb_img_akronim', 'move_pb_img_fase', 'move_pb_img_leadership', 'move_pb_img_model'
];

exports.tentangPage = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT setting_key, setting_value FROM website_settings WHERE setting_key IN (${MOVE_TENTANG_KEYS.map(() => '?').join(',')})`,
      MOVE_TENTANG_KEYS
    );
    const settings = {};
    rows.forEach(r => { settings[r.setting_key] = r.setting_value; });
    res.render('admin/move/tentang', {
      title: 'Edit Tentang MOVE',
      user: req.session,
      settings,
      csrfToken: req.session.csrfToken,
      success: req.query.success
    });
  } catch (err) {
    console.error(err);
    res.status(500).send('Terjadi kesalahan');
  }
};

exports.tentangSave = async (req, res) => {
  try {
    for (const key of MOVE_TENTANG_KEYS) {
      const value = req.body[key] !== undefined ? req.body[key] : '';
      await db.query(
        'INSERT INTO website_settings (setting_key, setting_value) VALUES (?,?) ON DUPLICATE KEY UPDATE setting_value=?',
        [key, value, value]
      );
    }
    // Invalidate cache MOVE agar halaman publik langsung update
    cache.delByPrefix('move_');
    res.redirect('/admin/move/tentang?success=1');
  } catch (err) {
    console.error(err);
    res.status(500).send('Terjadi kesalahan');
  }
};

exports.heroSave = async (req, res) => {
  try {
    const keys = ['move_hero_tagline', 'move_hero_deskripsi', 'move_hero_tombol'];
    for (const key of keys) {
      const val = req.body[key] !== undefined ? req.body[key] : '';
      await db.query(
        'INSERT INTO website_settings (setting_key, setting_value) VALUES (?,?) ON DUPLICATE KEY UPDATE setting_value=?',
        [key, val, val]
      );
    }
    cache.delByPrefix('move_');
    res.redirect('/admin/move/tentang?success=1#tab-hero');
  } catch (err) { console.error(err); res.status(500).send('Terjadi kesalahan'); }
};

// ── UPLOAD LOGO MOVE ──────────────────────────────────────────────────────────
const uploadLogoMove = createUpload('move-logo').single('logo_move');

exports.uploadLogoMove = (req, res) => {
  uploadLogoMove(req, res, async (err) => {
    if (err) return res.redirect('/admin/move/tentang?error=' + encodeURIComponent(err.message) + '#tab-hero');
    await compressImage(req, res, () => {});
    try {
      if (!req.file) return res.redirect('/admin/move/tentang?error=Tidak+ada+file#tab-hero');
      const filename = req.file.filename;
      await db.query(
        'INSERT INTO website_settings (setting_key, setting_value) VALUES (?,?) ON DUPLICATE KEY UPDATE setting_value=?',
        ['move_logo', filename, filename]
      );
      cache.delByPrefix('move_');
      res.redirect('/admin/move/tentang?success=1#tab-hero');
    } catch (e) {
      console.error('uploadLogoMove error:', e);
      res.status(500).send('Terjadi kesalahan');
    }
  });
};

// ── UPLOAD GAMBAR PEMBAHASAN ──────────────────────────────────────────────────
const VALID_PB_KEYS = ['move_pb_img_akronim', 'move_pb_img_fase', 'move_pb_img_leadership', 'move_pb_img_model'];

exports.pembahsanUpload = (req, res) => {
  uploadPembahasan(req, res, async (err) => {
    if (err) return res.redirect('/admin/move/tentang?error=' + encodeURIComponent(err.message) + '#tab-pembahasan');
    await compressImage(req, res, () => {});
    try {
      const { pb_key } = req.body;
      if (!VALID_PB_KEYS.includes(pb_key)) {
        return res.redirect('/admin/move/tentang?error=Key+tidak+valid#tab-pembahasan');
      }
      if (!req.file) {
        return res.redirect('/admin/move/tentang?error=Tidak+ada+file+yang+diupload#tab-pembahasan');
      }
      const filename = req.file.filename;
      await db.query(
        'INSERT INTO website_settings (setting_key, setting_value) VALUES (?,?) ON DUPLICATE KEY UPDATE setting_value=?',
        [pb_key, filename, filename]
      );
      cache.delByPrefix('move_');
      res.redirect('/admin/move/tentang?success=1#tab-pembahasan');
    } catch (e) {
      console.error('pembahsanUpload error:', e);
      res.status(500).send('Terjadi kesalahan');
    }
  });
};

exports.pembahsanDeleteImg = async (req, res) => {
  try {
    const { pb_key } = req.body;
    if (!VALID_PB_KEYS.includes(pb_key)) {
      return res.redirect('/admin/move/tentang?error=Key+tidak+valid#tab-pembahasan');
    }
    await db.query(
      'INSERT INTO website_settings (setting_key, setting_value) VALUES (?,?) ON DUPLICATE KEY UPDATE setting_value=?',
      [pb_key, '', '']
    );
    cache.delByPrefix('move_');
    res.redirect('/admin/move/tentang?success=1#tab-pembahasan');
  } catch (err) {
    console.error('pembahsanDeleteImg error:', err);
    res.status(500).send('Terjadi kesalahan');
  }
};

exports.galeriEdit = async (req, res) => {
  try {
    const gid = req.params.gid;
    const { judul } = req.body;
    const [rows] = await db.query('SELECT program_id FROM move_galeri WHERE id=?', [gid]);
    if (!rows.length) return res.redirect('/admin/move');
    await db.query('UPDATE move_galeri SET judul=? WHERE id=?', [judul || '', gid]);
    clearMoveCache();
    res.redirect(`/admin/move/${rows[0].program_id}/galeri?success=1`);
  } catch (err) {
    console.error(err);
    res.status(500).send('Terjadi kesalahan');
  }
};
