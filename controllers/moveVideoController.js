/**
 * moveVideoController.js
 * Manajemen video MOVE di panel admin — CRUD penuh seperti pola mitra.
 *
 * Route:
 *  GET  /admin/move/video              → index daftar video
 *  GET  /admin/move/video/create       → form tambah video
 *  POST /admin/move/video/create       → simpan video baru
 *  GET  /admin/move/video/:id/edit     → form edit video
 *  POST /admin/move/video/:id/edit     → simpan perubahan video
 *  POST /admin/move/video/:id/delete   → hapus video
 */

const db    = require('../config/database');
const cache = require('../utils/cache');

function clearVideoCache() {
  cache.delByPrefix('move_video');
  cache.delByPrefix('move_');
}

/** Konversi URL YouTube biasa → embed URL */
function toEmbedUrl(rawUrl) {
  if (!rawUrl) return '';
  rawUrl = rawUrl.trim();
  // Sudah dalam format embed
  if (rawUrl.indexOf('youtube.com/embed/') >= 0) return rawUrl;
  var vId = '';
  // Format: youtube.com/shorts/ID
  var shortsIdx = rawUrl.indexOf('youtube.com/shorts/');
  if (shortsIdx >= 0) {
    var afterShorts = rawUrl.substring(shortsIdx + 19);
    var slashIdx = afterShorts.indexOf('/');
    var qIdx0 = afterShorts.indexOf('?');
    var endIdx = Math.min(
      slashIdx >= 0 ? slashIdx : afterShorts.length,
      qIdx0  >= 0 ? qIdx0  : afterShorts.length
    );
    vId = afterShorts.substring(0, endIdx);
  }
  // Format: youtube.com/watch?v=ID
  if (!vId) {
    var wIdx = rawUrl.indexOf('v=');
    if (wIdx >= 0) {
      var afterW = rawUrl.substring(wIdx + 2);
      var ampIdx = afterW.indexOf('&');
      vId = ampIdx >= 0 ? afterW.substring(0, ampIdx) : afterW;
    }
  }
  // Format: youtu.be/ID
  if (!vId) {
    var beIdx = rawUrl.indexOf('youtu.be/');
    if (beIdx >= 0) {
      var afterBe = rawUrl.substring(beIdx + 9);
      var qIdx = afterBe.indexOf('?');
      vId = qIdx >= 0 ? afterBe.substring(0, qIdx) : afterBe;
    }
  }
  return vId ? 'https://www.youtube.com/embed/' + vId : '';
}

// ── INDEX ─────────────────────────────────────────────────────────────────────
exports.index = async (req, res) => {
  try {
    const [videos] = await db.query('SELECT * FROM move_video ORDER BY urutan ASC, id ASC');
    res.render('admin/move/video', {
      title: 'Kelola Video MOVE',
      user: req.session,
      videos,
      toEmbedUrl,
      success: req.query.success,
      error:   req.query.error
    });
  } catch (err) {
    console.error('moveVideoController.index error:', err);
    res.status(500).send('Terjadi kesalahan');
  }
};

// ── CREATE PAGE ───────────────────────────────────────────────────────────────
exports.createPage = (req, res) => {
  res.render('admin/move/video-form', {
    title: 'Tambah Video MOVE',
    user:  req.session,
    video: null,
    csrfToken: req.session.csrfToken
  });
};

// ── CREATE ────────────────────────────────────────────────────────────────────
exports.create = async (req, res) => {
  try {
    const { judul, url_youtube, deskripsi, urutan, status } = req.body;
    if (!judul || !url_youtube) {
      return res.redirect('/admin/move/video/create?error=' + encodeURIComponent('Judul dan URL YouTube wajib diisi'));
    }
    await db.query(
      'INSERT INTO move_video (judul, url_youtube, deskripsi, urutan, status) VALUES (?,?,?,?,?)',
      [judul, url_youtube.trim(), deskripsi || '', parseInt(urutan) || 0, status || 'aktif']
    );
    clearVideoCache();
    res.redirect('/admin/move/video?success=1');
  } catch (err) {
    console.error('moveVideoController.create error:', err);
    res.status(500).send('Terjadi kesalahan');
  }
};

// ── EDIT PAGE ─────────────────────────────────────────────────────────────────
exports.editPage = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM move_video WHERE id = ?', [req.params.id]);
    const video = rows[0];
    if (!video) return res.redirect('/admin/move/video?error=Video+tidak+ditemukan');
    res.render('admin/move/video-form', {
      title: 'Edit Video MOVE',
      user:  req.session,
      video,
      csrfToken: req.session.csrfToken
    });
  } catch (err) {
    console.error('moveVideoController.editPage error:', err);
    res.status(500).send('Terjadi kesalahan');
  }
};

// ── UPDATE ────────────────────────────────────────────────────────────────────
exports.update = async (req, res) => {
  try {
    const id = req.params.id;
    const { judul, url_youtube, deskripsi, urutan, status } = req.body;
    if (!judul || !url_youtube) {
      return res.redirect('/admin/move/video/' + id + '/edit?error=' + encodeURIComponent('Judul dan URL YouTube wajib diisi'));
    }
    await db.query(
      'UPDATE move_video SET judul=?, url_youtube=?, deskripsi=?, urutan=?, status=? WHERE id=?',
      [judul, url_youtube.trim(), deskripsi || '', parseInt(urutan) || 0, status || 'aktif', id]
    );
    clearVideoCache();
    res.redirect('/admin/move/video?success=1');
  } catch (err) {
    console.error('moveVideoController.update error:', err);
    res.status(500).send('Terjadi kesalahan');
  }
};

// ── DELETE ────────────────────────────────────────────────────────────────────
exports.delete = async (req, res) => {
  try {
    await db.query('DELETE FROM move_video WHERE id = ?', [req.params.id]);
    clearVideoCache();
    res.redirect('/admin/move/video?success=1');
  } catch (err) {
    console.error('moveVideoController.delete error:', err);
    res.status(500).send('Terjadi kesalahan');
  }
};

exports.toEmbedUrl = toEmbedUrl;
