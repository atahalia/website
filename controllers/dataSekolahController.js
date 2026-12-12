const db = require('../config/database');

exports.index = async (req, res) => {
  const activeTab = req.query.tab || 'guru';
  try {
    const [guru] = await db.query('SELECT * FROM guru ORDER BY nama ASC');
    const [siswa] = await db.query(`SELECT * FROM siswa ORDER BY CASE WHEN kelas LIKE 'X %' OR kelas='X' THEN 1 WHEN kelas LIKE 'XI %' OR kelas='XI' THEN 2 WHEN kelas LIKE 'XII %' OR kelas='XII' THEN 3 ELSE 4 END, kelas, nama ASC`);
    const [jurusan] = await db.query('SELECT * FROM jurusan ORDER BY kode ASC');
    const [alumni] = await db.query('SELECT * FROM alumni ORDER BY created_at DESC');
    const [[alumniStats]] = await db.query('SELECT COUNT(*) as total, SUM(status="pending") as pending, SUM(status="disetujui") as disetujui FROM alumni');

    res.render('admin/data-sekolah', {
      title: 'Data Sekolah',
      user: req.session,
      activeTab,
      guru, siswa, jurusan, alumni, alumniStats,
      success: req.query.success,
      error: req.query.error || null,
      message: req.session.message || null
    });
    delete req.session.message;
  } catch (err) {
    console.error(err);
    res.status(500).send('Terjadi kesalahan');
  }
};
