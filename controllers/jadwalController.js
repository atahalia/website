/**
 * jadwalController.js
 * Kelola jadwal KBM dari admin panel
 */
const db = require('../config/database');

const NAMA_HARI = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];

// ── ADMIN: INDEX ──────────────────────────────────────────────────────────────
exports.index = async (req, res) => {
  try {
    const [jadwal] = await db.query(
      'SELECT * FROM jadwal_kbm ORDER BY hari ASC, tipe ASC, urutan ASC'
    );
    // Kelompokkan per hari+tipe
    const grouped = {};
    jadwal.forEach(j => {
      const key = j.hari + '_' + j.tipe;
      if (!grouped[key]) grouped[key] = { hari: j.hari, tipe: j.tipe, namaHari: NAMA_HARI[j.hari], items: [] };
      grouped[key].items.push(j);
    });
    res.render('admin/jadwal/index', {
      title: 'Kelola Jadwal KBM',
      user: req.session,
      csrfToken: req.session.csrfToken,
      grouped: Object.values(grouped),
      NAMA_HARI,
      success: req.query.success,
      error: req.query.error,
      tab: req.query.tab || '1_biasa'
    });
  } catch (err) { console.error(err); res.status(500).send('Terjadi kesalahan'); }
};

// ── ADMIN: TAMBAH JAM ─────────────────────────────────────────────────────────
exports.add = async (req, res) => {
  try {
    const { hari, tipe, label, mulai_jam, mulai_menit, akhir_jam, akhir_menit, istirahat, urutan } = req.body;
    await db.query(
      'INSERT INTO jadwal_kbm (hari,tipe,label,mulai_jam,mulai_menit,akhir_jam,akhir_menit,istirahat,urutan) VALUES (?,?,?,?,?,?,?,?,?)',
      [hari, tipe||'biasa', label, mulai_jam, mulai_menit, akhir_jam, akhir_menit, istirahat==='1'?1:0, urutan||0]
    );
    res.redirect(`/admin/jadwal?tab=${hari}_${tipe||'biasa'}&success=1`);
  } catch (err) { console.error(err); res.status(500).send('Terjadi kesalahan'); }
};

// ── ADMIN: EDIT JAM ───────────────────────────────────────────────────────────
exports.edit = async (req, res) => {
  try {
    const { label, mulai_jam, mulai_menit, akhir_jam, akhir_menit, istirahat, urutan } = req.body;
    const [rows] = await db.query('SELECT hari,tipe FROM jadwal_kbm WHERE id=?', [req.params.id]);
    await db.query(
      'UPDATE jadwal_kbm SET label=?,mulai_jam=?,mulai_menit=?,akhir_jam=?,akhir_menit=?,istirahat=?,urutan=? WHERE id=?',
      [label, mulai_jam, mulai_menit, akhir_jam, akhir_menit, istirahat==='1'?1:0, urutan||0, req.params.id]
    );
    const tab = rows.length ? `${rows[0].hari}_${rows[0].tipe}` : '1_biasa';
    res.redirect(`/admin/jadwal?tab=${tab}&success=1`);
  } catch (err) { console.error(err); res.status(500).send('Terjadi kesalahan'); }
};

// ── ADMIN: HAPUS JAM ──────────────────────────────────────────────────────────
exports.delete = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT hari,tipe FROM jadwal_kbm WHERE id=?', [req.params.id]);
    await db.query('DELETE FROM jadwal_kbm WHERE id=?', [req.params.id]);
    const tab = rows.length ? `${rows[0].hari}_${rows[0].tipe}` : '1_biasa';
    res.redirect(`/admin/jadwal?tab=${tab}&success=1`);
  } catch (err) { console.error(err); res.status(500).send('Terjadi kesalahan'); }
};

// ── API: Ambil jadwal untuk home.ejs (JSON) ───────────────────────────────────
exports.apiJadwal = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT hari,tipe,label,mulai_jam,mulai_menit,akhir_jam,akhir_menit,istirahat FROM jadwal_kbm ORDER BY hari,tipe,urutan'
    );
    // Format untuk JS: { '1_upacara': [...], '1_biasa': [...], 2: [...], ... }
    const result = {};
    rows.forEach(r => {
      const key = r.hari === 1 ? `${r.hari}_${r.tipe}` : String(r.hari);
      if (!result[key]) result[key] = [];
      result[key].push({
        label: r.label,
        mulai: r.mulai_jam * 60 + r.mulai_menit,
        akhir: r.akhir_jam * 60 + r.akhir_menit,
        istirahat: r.istirahat === 1
      });
    });
    res.json(result);
  } catch (err) { res.status(500).json({ error: err.message }); }
};
