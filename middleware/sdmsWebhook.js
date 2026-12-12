/**
 * SDMS Webhook Middleware untuk smkn1kras.sch.id
 * Verifikasi HMAC-SHA256 dari SDMS lalu proses event siswa
 */

const crypto = require('crypto');
const db     = require('../config/database');

const SDMS_SECRET = process.env.SDMS_WEBHOOK_SECRET || 'sdms_lms_secret';

const log  = (msg) => console.log(`[SDMS-Webhook] ${new Date().toISOString().slice(11,19)} ${msg}`);
const warn = (msg) => console.warn(`[SDMS-Webhook] ⚠ ${msg}`);

// ── Verifikasi signature ───────────────────────────────────────────────────
const verifySDMS = (req, res, next) => {
  const sig = req.headers['x-api-signature'] || req.headers['x-signature'];
  if (sig) {
    try {
      const expected = crypto
        .createHmac('sha256', SDMS_SECRET)
        .update(JSON.stringify(req.body))
        .digest('hex');
      const a = Buffer.from(sig,      'hex');
      const b = Buffer.from(expected, 'hex');
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) return next();
    } catch { /* fall through */ }
    warn(`Signature tidak valid dari ${req.ip}`);
    return res.status(401).json({ received: false, message: 'Unauthorized' });
  }
  // Fallback plain secret
  const plain = req.headers['x-sdms-secret'];
  if (plain && plain === SDMS_SECRET) return next();

  warn(`Unauthorized dari ${req.ip}`);
  return res.status(401).json({ received: false, message: 'Unauthorized' });
};

// ── Upsert siswa ke tabel `siswa` ─────────────────────────────────────────
async function upsertSiswa(payload) {
  const nis       = payload.nis   || payload.nisn || null;
  const nisn      = payload.nisn  || null;
  const nama      = payload.nama  || null;
  const kelas     = payload.kelas?.nama || payload.kelas_nama || payload.kelas || null;
  const jurusan   = payload.jurusan?.nama || payload.jurusan_nama || payload.jurusan || null;
  const jk        = payload.jenis_kelamin || payload.jenisKelamin || null;
  const tglLahir  = payload.tanggal_lahir || null;
  const tahunMasuk= payload.tahun_masuk   || null;
  const status    = payload.status        || 'Aktif';
  const noHp      = payload.no_hp         || null;
  const alamat    = payload.alamat        || null;
  const sdmsId    = payload.id            || null;

  if (!nis && !nisn) return 'skipped';

  const identifier = nis || nisn;
  const [existing] = await db.query('SELECT id FROM siswa WHERE nis = ?', [identifier]);

  if (existing.length > 0) {
    await db.query(
      `UPDATE siswa SET
        nama=?, kelas=?, jurusan=?, jenis_kelamin=?,
        tanggal_lahir=?, tahun_masuk=?, status=?,
        no_hp=?, alamat=?, nisn=?, sdms_id=?, sdms_synced_at=NOW()
       WHERE nis=?`,
      [nama, kelas, jurusan, jk, tglLahir, tahunMasuk, status,
       noHp, alamat, nisn, sdmsId, identifier]
    );
    return 'updated';
  }

  await db.query(
    `INSERT INTO siswa
      (nis, nisn, nama, kelas, jurusan, jenis_kelamin,
       tanggal_lahir, tahun_masuk, status, no_hp, alamat, sdms_id, sdms_synced_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,NOW())`,
    [identifier, nisn, nama, kelas, jurusan, jk,
     tglLahir, tahunMasuk, status, noHp, alamat, sdmsId]
  );
  return 'inserted';
}

// ── Handler utama webhook ──────────────────────────────────────────────────
const handleWebhook = async (req, res) => {
  const { event, payload } = req.body;
  if (!event || !payload) {
    return res.status(400).json({ received: false, message: 'event dan payload wajib ada' });
  }

  log(`Event: ${event} | ${payload?.nama || payload?.id || ''}`);
  res.json({ received: true, event }); // balas cepat agar SDMS tidak timeout

  setImmediate(async () => {
    try {
      switch (event) {
        case 'siswa.created':
        case 'siswa.updated': {
          const r = await upsertSiswa(payload);
          log(`Siswa ${r}: ${payload.nama}`);
          break;
        }
        case 'siswa.deleted': {
          const id = payload.nis || payload.nisn || payload.id;
          if (id) {
            await db.query(
              'UPDATE siswa SET status=? WHERE nis=? OR nisn=? OR sdms_id=?',
              ['Keluar', id, id, id]
            );
            log(`Siswa nonaktif: ${id}`);
          }
          break;
        }
        case 'bulk.sync': {
          const items = Array.isArray(payload.items) ? payload.items
                      : Array.isArray(payload.siswa)  ? payload.siswa.map(s => ({ event:'siswa.updated', payload:s }))
                      : [];
          let ins=0, upd=0, skip=0;
          for (const item of items) {
            const p = item.payload || item;
            const e = item.event  || 'siswa.updated';
            if (e.startsWith('siswa.')) {
              const r = await upsertSiswa(p).catch(() => 'error');
              if (r === 'inserted') ins++;
              else if (r === 'updated') upd++;
              else skip++;
            }
          }
          log(`Bulk sync selesai: ${ins} baru, ${upd} update, ${skip} skip`);
          break;
        }
        case 'ping':
          log('Ping dari SDMS — OK ✓');
          break;
        default:
          warn(`Event tidak dikenal: ${event}`);
      }
    } catch (err) {
      warn(`Error proses ${event}: ${err.message}`);
    }
  });
};

module.exports = { verifySDMS, handleWebhook };
