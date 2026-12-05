# SPEC: Tema Clover Kingdom untuk Nexus Office (dev copy)

## Tujuan
Refine visual 3D Nexus Office menjadi vibe Clover Kingdom (Black Clover): kastil kerajaan sihir, menara batu, spanduk kerajaan, grimoire/mana — TAPI tetap kantor modern: komputer, monitor menyala, meja kerja, kursi. Kombinasi "magic kingdom × tech office". Jangan aneh/berantakan; harus rapi, khas, dan tetap smooth.

## Lokasi kerja (WAJIB)
- Kerja HANYA di `/root/nexus-office-dev` (copy dari `/root/nexus-office`).
- JANGAN sentuh `/root/nexus-office` (live), `core.py`, `server.py`, `mcp_server.py`, `config/office.json`, `.runtime`, atau systemd service.
- Boleh mengubah: `web/nexus-v3/geometry.js`, `web/nexus-v3/view.js`, `web/nexus-v3/styles.css`, `web/style.css`, `web/nexus-v3/roster.js` (hanya warna/skin, JANGAN id/nama/tim), `web/index.html` (hanya teks label/caption).
- `web/nexus-v3/model.js` (layout, navigasi, simulasi) JANGAN diubah kecuali terpaksa; kalau perlu ubah, jaga API class OfficeSimulation & createLayout tetap sama.

## Arahan desain
1. **Big Brain → Grimoire Tower**: struktur pusat jadi menara batu kecil dengan buku grimoire terbuka bercahaya di puncaknya (clover 4 daun sebagai emblem). Tetap ada label BIG BRAIN. Partikel knowledge transfer tetap hijau-mint glow (mana).
2. **Lantai & dinding**: lantai batu kastil (warna abu hangat #8a8378-ish) dengan aksen emas tipis di jalur tengah; dinding bata batu rendah dengan puncak battlement (crenellation) di dinding belakang tiap tim. Tinggi dinding tetap ≤2.5 agar agen terlihat.
3. **Spanduk tim**: tiap tim punya spanduk menggantung di dinding belakang dengan warna tim (reports ungu #c6b6ef, engineering hijau #91d8cb, supervision emas #ebc785, intelligence biru #9bbfed) + emblem sederhana (bintang/buku/pedang/teropong boleh bentuk geometris sederhana).
4. **Komputer & meja tetap modern**: meja kayu gelap, monitor menyala (emissive), keyboard. Boleh tambah detail: lilin/lantern kecil di sudut meja (glow hangat), rak buku ala perpustakaan kastil menggantikan sebagian shelf.
5. **Lingkungan**: skyline kota tetap (jauh di belakang), tapi beberapa bangunan diganti siluet menara kastil dengan atap kerucut. Tambah 2-4 menara kastil di perimeter office (di luar bounds, tidak menghalangi kamera) dengan bendera kecil.
6. **Langit & cahaya**: palet timePalette boleh digeser sedikit lebih hangat (golden hour kerajaan), tapi mekanisme auto/morning/evening/night dan skyCanvas JANGAN dihapus.
7. **Karakter**: skin/tampilan agen tetap (8 karakter dengan identitas rambut/jas masing-masing). Boleh tambah jubah pendek (cloak) di punggung dengan warna tim — geometri sederhana, jangan sampai clipping aneh saat duduk/jalan.
8. **Performa**: semua elemen baru yang berulang WAJIB InstancedMesh atau reuse geometry/material cache (pola `shape()`/`box()` di geometry.js). Target draw calls tidak naik >30% dari sebelumnya. Jangan tambah texture eksternal; semua procedural.

## Verifikasi wajib (sebelum receipt completed)
- `node --check --input-type=module < web/nexus-v3/geometry.js` (dan semua file .js yang diubah) → harus OK.
- `cd /root/nexus-office-dev && python3 -m unittest discover -s tests -q` → 18 test harus tetap PASS (test tidak menyentuh web/, tapi pastikan tidak ada yang rusak).
- Tulis ringkasan perubahan per file + cara swap ke live (JANGAN swap sendiri; swap dilakukan manusia/parent setelah approve).

## Mitigasi error
- Kalau satu elemen gagal (mis. cloak clipping), skip elemen itu, lanjut elemen lain, catat di receipt sebagai known issue. JANGAN gagal total karena satu detail.
- Kalau node/python tidak tersedia untuk check, catat dan tetap lanjut; verifikasi syntax manual.
- Jangan pernah menghapus file yang ada; edit targeted. Backup file sebelum edit besar: `cp file file.bak` di dalam dev dir.
- Receipt JSON wajib: {"status":"completed","summary":"...","artifacts":[...]} — status completed hanya jika verifikasi utama jalan; kalau terblokir total, status blocked + alasan jujur.