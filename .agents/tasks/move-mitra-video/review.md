# Review: Implementasi Section Jaringan Mitra MOVE & Video MOVE

## Kriteria 1 — `views/frontend/move-index.ejs` : urutan section dan konten

**Urutan section** (berdasarkan marker komentar `═══`):
1. HERO
2. TENTANG MOVE
3. PILIH JURUSAN
4. NILAI UTAMA
5. **JARINGAN MITRA MOVE** ← setelah Nilai Utama ✔
6. **VIDEO MOVE** ← setelah Mitra ✔
7. SEMUA PROYEK ← sebelum Berita ✔

Urutan memenuhi spesifikasi: Mitra setelah Nilai Utama, Video setelah Mitra, keduanya sebelum Proyek.

**Tidak ada regex dalam EJS tag `<% %>`**  
Seluruh logika JavaScript di dalam `<% %>` menggunakan `.indexOf`, `.substring`, `forEach`, `split`, `filter` — tidak ada `RegExp` maupun literal `/pattern/`. ✔

**Tidak ada inline `onclick` dengan apostrophe**  
Tidak ditemukan atribut `onclick` di file EJS frontend. ✔

**Variabel `tentang.move_video_embed_url` digunakan untuk embed**  
Section Video menggunakan `src="<%= tentang.move_video_embed_url %>"` bukan `move_video_url` langsung. ✔

---

## Kriteria 2 — `views/admin/move/tentang.ejs` : tab Video

Tab "🎬 Video" ditambahkan dalam baris tab navigasi (`data-tab="video"`).  
Panel `id="tab-video"` berisi `<input type="text" name="move_video_url" ...>` dengan placeholder dan catatan format yang benar (youtube.com/watch?v= dan youtu.be/). ✔

---

## Kriteria 3 — `controllers/moveAdminController.js` : MOVE_TENTANG_KEYS

```js
const MOVE_TENTANG_KEYS = [
  ...
  'move_video_url'   // ← ada, baris terakhir array
];
```
Key `'move_video_url'` hadir, sehingga `tentangPage` membacanya dari DB dan `tentangSave` menyimpannya. ✔

---

## Kriteria 4 — `controllers/frontendController.js` : konversi URL ke embed

Blok konversi (frontendController.js, dalam `exports.moveIndex`, setelah build `tentang` object):

```js
var rawVideoUrl = tentang.move_video_url || '';
var embedUrl = '';
if (rawVideoUrl) {
  var vidId = '';
  var watchIdx = rawVideoUrl.indexOf('v=');
  if (watchIdx >= 0) {
    var afterV = rawVideoUrl.substring(watchIdx + 2);
    var ampIdx = afterV.indexOf('&');
    vidId = ampIdx >= 0 ? afterV.substring(0, ampIdx) : afterV;
  } else {
    var beIdx = rawVideoUrl.indexOf('youtu.be/');
    if (beIdx >= 0) {
      var afterBe = rawVideoUrl.substring(beIdx + 9);
      var qIdx = afterBe.indexOf('?');
      vidId = qIdx >= 0 ? afterBe.substring(0, qIdx) : afterBe;
    }
  }
  if (vidId) embedUrl = 'https://www.youtube.com/embed/' + vidId;
}
tentang.move_video_embed_url = embedUrl;
```

Implementasi menggunakan `indexOf`/`substring` tanpa regex. ✔  
Jika `move_video_url` kosong atau null (`tentang.move_video_url || ''`), `rawVideoUrl` adalah string kosong, blok konversi tidak dieksekusi, dan `tentang.move_video_embed_url` di-set ke `''`. ✔

---

## Kriteria 5 — Tidak ada potensi error 500

**Akses properti undefined:**
- `tentang` selalu objek karena diinisialisasi sebagai `{}` kemudian diisi dari `rows.forEach`.
- `tentang.move_video_embed_url` selalu di-assign (string kosong atau embed URL) sebelum `res.render`. Tidak ada jalur di mana ia `undefined`. ✔

**Guard `if (tentang.move_video_embed_url)` di EJS:**  
```ejs
<% if (tentang.move_video_embed_url) { %>
  <iframe src="<%= tentang.move_video_embed_url %>" ...>
<% } else { %>
  ... placeholder "Video Segera Hadir" ...
<% } %>
```
Guard ada dan mencakup kedua cabang. ✔

---

## Temuan Material

Tidak ada blocker ditemukan.

---

## Verdict

**APPROVED**
