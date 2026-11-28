/**
 * moveMitraController.js
 * Manajemen mitra MOVE di panel admin.
 */

const db = require('../config/database');
const cache = require('../utils/cache');
const { createUpload } = require('../middleware/uploadSecurity');
const compressImage = require('../middleware/compressImage');

const uploadLogo = createUpload('move-mitra').single('logo');

function clearMitraCache() {
  cache.delByPrefix('move_mitra');
}

exports.index = async (req, res) => {
  try {
    const [mitra] = await db.query('SELECT * FROM move_mitra ORDER BY urutan ASC, id ASC');
    res.render('admin/move/mitra', {
      title: 'Kelola Mitra MOVE',
      user: req.session,
      mitra,
      success: req.query.success,
      error: req.query.error
    });
  } catch (err) {
    console.error('moveMitraController.index error:', err);
    res.status(500).send('Terjadi kesalahan');
  }
};

exports.createPage = async (req, res) => {
  try {
    res.render('admin/move/mitra-form', {
      title: 'Tambah Mitra MOVE',
      user: req.session,
      mitra: null,
      csrfToken: req.session.csrfToken
    });
  } catch (err) {
    console.error('moveMitraController.createPage error:', err);
    res.status(500).send('Terjadi kesalahan');
  }
};

exports.create = (req, res) => {
  uploadLogo(req, res, async (err) => {
    if (err) return res.redirect('/admin/move/mitra/create?error=' + encodeURIComponent(err.message));
    await compressImage(req, res, () => {});
    try {
      const { nama, deskripsi, url_website, urutan, status } = req.body;
      const logo = req.file ? req.file.filename : null;
      await db.query(
        'INSERT INTO move_mitra (nama, deskripsi, url_website, logo, urutan, status) VALUES (?,?,?,?,?,?)',
        [nama, deskripsi || '', url_website || '', logo, urutan || 0, status || 'aktif']
      );
      clearMitraCache();
      res.redirect('/admin/move/mitra?success=1');
    } catch (e) {
      console.error('moveMitraController.create error:', e);
      res.status(500).send('Terjadi kesalahan');
    }
  });
};

exports.editPage = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM move_mitra WHERE id = ?', [req.params.id]);
    const mitra = rows[0];
    if (!mitra) return res.redirect('/admin/move/mitra?error=Mitra+tidak+ditemukan');
    res.render('admin/move/mitra-form', {
      title: 'Edit Mitra MOVE',
      user: req.session,
      mitra,
      csrfToken: req.session.csrfToken
    });
  } catch (err) {
    console.error('moveMitraController.editPage error:', err);
    res.status(500).send('Terjadi kesalahan');
  }
};

exports.update = (req, res) => {
  const id = req.params.id;
  uploadLogo(req, res, async (err) => {
    if (err) return res.redirect('/admin/move/mitra/' + id + '/edit?error=' + encodeURIComponent(err.message));
    await compressImage(req, res, () => {});
    try {
      const { nama, deskripsi, url_website, urutan, status } = req.body;
      if (req.file) {
        await db.query(
          'UPDATE move_mitra SET nama=?, deskripsi=?, url_website=?, logo=?, urutan=?, status=? WHERE id=?',
          [nama, deskripsi || '', url_website || '', req.file.filename, urutan || 0, status || 'aktif', id]
        );
      } else {
        await db.query(
          'UPDATE move_mitra SET nama=?, deskripsi=?, url_website=?, urutan=?, status=? WHERE id=?',
          [nama, deskripsi || '', url_website || '', urutan || 0, status || 'aktif', id]
        );
      }
      clearMitraCache();
      res.redirect('/admin/move/mitra?success=1');
    } catch (e) {
      console.error('moveMitraController.update error:', e);
      res.status(500).send('Terjadi kesalahan');
    }
  });
};

exports.delete = async (req, res) => {
  try {
    await db.query('DELETE FROM move_mitra WHERE id = ?', [req.params.id]);
    clearMitraCache();
    res.redirect('/admin/move/mitra?success=1');
  } catch (err) {
    console.error('moveMitraController.delete error:', err);
    res.status(500).send('Terjadi kesalahan');
  }
};
