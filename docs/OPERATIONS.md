# Nexus Office - Operasional VPS

## Akses
- Server bind localhost: http://127.0.0.1:8765 (di VPS)
- Dari laptop: tunnel SSH
  ssh -i ~/.ssh/id_ed25519_vps -p 21045 -N -L 8765:127.0.0.1:8765 root@103.253.245.50
  lalu buka http://127.0.0.1:8765
- Launcher Windows: D:/nexus-office/open-office.bat (buka tunnel + browser)
- Jangan expose ke internet publik: office menjalankan Hermes sebagai root.

## Service
- systemd: nexus-office.service (Restart=on-failure)
- Restart: systemctl restart nexus-office
- Log: journalctl -u nexus-office -n 50

## Profil agen
- 9 profil: office-atlas/axel/echo/lyra/mira/nova/orion/pixel/sage
- Model default: cx/gpt-5.6-sol via 9router (127.0.0.1:20128)
  Model gemini (hermes-combo) memotong tool call setelah 2-4 langkah -> jangan dipakai.
- gateway.lock/parked stale dibersihkan otomatis oleh core.py sebelum spawn.

## Tema
- Clover Kingdom: parapet berkrenelasi, spanduk tim, grimoire tower (Big Brain),
  menara perimeter berkerucut, lantai batu + garis emas, jubah tim, lantern meja.
- File: web/nexus-v3/{geometry,view,model}.js
- Backup sebelum swap lama: /root/swaps/web-before-clover-*
- Dev copy: /root/nexus-office-dev (uji di port 8766 sebelum swap)

## Verifikasi cepat
- curl -s http://127.0.0.1:8765/api/session
- python3 -m unittest discover -s tests -q  (18 test)
- node --check --input-type=module < web/nexus-v3/geometry.js

## Realisme render (2026-11)
- Tekstur prosedural CanvasTexture: lantai batu (`stone`) dan jalur kayu (`wood`) di geometry.js
- Shadow map PCFSoft 1024, hanya objek dalam radius kantor yang casting; refresh tiap 2 frame
- 4 PointLight hangat per tim + 1 PointLight mint di grimoire; palet malam dinaikkan (intensity .9, ambient 1.6)
- Geometri: bola detail 2, silinder 18 segmen, kerucut 14 segmen; material smooth untuk bentuk lengkung

## Pemeliharaan storage
- scripts/prune.sh — hapus cache/log profil, snapshot web lama, run >7 hari, checkpoint+VACUUM DB
- Jalankan manual atau via cron bulanan: `/root/nexus-office/scripts/prune.sh`
- Rollback tema: snapshot web di /root/swaps/web-before-* (sisakan satu)

## Lingkungan ground-level (2026-11-22)
Framing penthouse mengambang diganti kampung produksi Clover Kingdom di tanah:
- `geometry.js`: tanah `PlaneGeometry(420,420)` y=-.09, bukit melingkar r=150-190, halaman batu 40x32, jalur kayu, verge rumput, fondasi batu per tim, lapak pasar (kanopi merah/biru), tumpukan jerami, sumur, kastil (keep 20x22x15 + tirai benteng z=-46 + gerbang) dan 3 menara setinggi ~41.
- `view.js`: `buildCity()` jadi desa (26 rumah instanced, atap `#7a4a3a/#5a4a3e/#4a5b6e/#6b3f36`, jendela hangat) + 40 blob bayangan kontak supaya rumah menapak; kabut `Fog(near 115, far 340)`; kamera ortho `zoom .34` target `(0,14,-30)`; `minZoom .26`.
- Label: declutter layar (ukuran di-cache, update tiap 30 frame) + label agen disembunyikan saat `camera.zoom < .5` → 0 tumpang tindih.
- Verifikasi live: 60 FPS, 362 draw call, 63k tri, 8 agen, 8 tekstur, 40 blob, 5 label, 0 overlap.
- Backup: `/root/swaps/web-before-village-20261122-0204`, `/root/swaps/web-before-kastil-20261122-0209`.

## Akses 24/7 dari mana saja (2026-11-23)
Office tetap hidup setelah reboot dan bisa dibuka tanpa SSH tunnel:
- `http://vps-76-ffbf26.tail8d4104.ts.net:8080` (tailnet only, proxy `tailscale serve --bg --http=8080 http://127.0.0.1:8765`).
- Server tetap bind `127.0.0.1:8765`; tidak ada port publik yang dibuka. Akses hanya dari device yang login Tailscale di tailnet `tail8d4104.ts.net`.
- Host allowlist: `server.py` membaca env `NEXUS_ALLOWED_HOSTS` (comma separated), diisi lewat drop-in `/etc/systemd/system/nexus-office.service.d/restart.conf` berisi `Restart=always`, `RestartSec=5`, `StartLimitIntervalSec=0`, `Environment=NEXUS_ALLOWED_HOSTS=vps-76-ffbf26.tail8d4104.ts.net:8080,vps-76-ffbf26:8080`.
- `systemd-networkd-wait-online.service` di-mask; sebelumnya menahan boot 2 menit sehingga office telat nyala.
- Uji: reboot VPS â†’ office balas 200 dalam ~50 detik, 8 agen tampil, `connected true`.
- Rollback bila perlu: `systemctl unmask systemd-networkd-wait-online.service`, hapus drop-in, `tailscale serve --http=8080 off`.
