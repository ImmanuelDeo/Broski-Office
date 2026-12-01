# Nexus · Hermes Virtual Office — Broski-Office

Kantor virtual multi-agent untuk mengoordinasikan agen AI kreatif: ruang kerja 3D lokal, orkestrasi worker/reviewer, adapter Hermes, dan server MCP yang menghubungkan agen eksternal ke office API.

[![M8ven Score](https://m8ven.ai/badge/mcp/immanueldeo-broski-office-wn6gga?v=bfa1377b53f32c9da4fc03589b966187)](https://m8ven.ai/mcp/immanueldeo-broski-office-wn6gga?s=readme)

Mulai dari [START_HERE.md](START_HERE.md); untuk menyerahkan setup ke Hermes lokal, lihat [HERMES_HANDOFF.md](HERMES_HANDOFF.md). Arsitektur dan batasan ada di [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) dan [docs/REFERENCE_AND_LIMITS.md](docs/REFERENCE_AND_LIMITS.md).

## Kebutuhan

- Python 3.10 atau lebih baru. Seluruh inti (server, core, MCP bridge) memakai standard library — tidak ada dependensi pihak ketiga.
- Browser modern untuk frontend `web/`.

## Menjalankan

```bash
git clone https://github.com/ImmanuelDeo/Broski-Office.git
cd Broski-Office
python server.py
```

Buka http://127.0.0.1:8765. Port dan mode diatur di `config/office.json` (`port`, `mode`), dan bisa ditimpa lewat `--port` atau `--config`. Mode live memerlukan instalasi Hermes di mesin Anda. Launcher alternatif: `start.ps1` (Windows) atau `start.sh`.

## Server MCP

`mcp_server.py` adalah bridge MCP berbasis stdio (JSON-RPC per baris) di atas office HTTP service. Agen MCP tidak menulis langsung ke state: semua penulisan diserialisasi oleh office service lewat `POST` ke http://127.0.0.1:8765.

| Tool | Fungsi | Semantik (`annotations`) |
| --- | --- | --- |
| `office_brain` | Membaca/mencari memori bersama. Hanya note berstatus `approved` dan source berstatus `ready` yang dikembalikan; hasil dipotong pada 8 source dan 20 note agar respons tetap terbatas. | read-only, idempoten, tidak destruktif, world tertutup (`readOnlyHint: true`, `destructiveHint: false`, `idempotentHint: true`, `openWorldHint: false`) |
| `office_propose_memory` | Mengusulkan pengetahuan baru untuk ditinjau manusia. Tidak mengubah file memori Hermes secara langsung. | menulis entri `pending` baru, tidak destruktif, tidak idempoten (panggilan berulang membuat proposal terpisah), world tertutup |
| `office_progress` | Melaporkan progres task yang sedang dipegang proses Hermes (`task_id` default dari `NEXUS_TASK_ID`). | menulis progres monotonik (`MAX(progress, …)`), tidak destruktif, idempoten, world tertutup |

Setiap tool mendeklarasikan keempat hint secara eksplisit sesuai handler-nya, sehingga host MCP dapat menampilkan peringatan atau menyaring tool otomatis. Bridge hanya berbicara ke office service loopback; kegagalan validasi maupun error dari service dikembalikan sebagai `isError: true` dengan pesan aslinya, bukan status HTTP mentah.

Konfigurasi klien MCP (Claude Desktop, Cursor, atau klien lain yang mendukung stdio):

```json
{
  "mcpServers": {
    "nexus-office": {
      "command": "python",
      "args": ["C:/path/to/Broski-Office/mcp_server.py"],
      "env": {
        "NEXUS_URL": "http://127.0.0.1:8765",
        "NEXUS_DATA_DIR": "C:/path/to/Broski-Office/.runtime"
      }
    }
  }
}
```

Environment variable:

- `NEXUS_URL` — alamat office HTTP service. Wajib loopback (`127.0.0.1` atau `localhost`); skema selain HTTP dan host non-loopback ditolak.
- `NEXUS_DATA_DIR` — direktori state lokal, default `.runtime/`. File `token` di dalamnya dipakai sebagai bearer token ke office API.
- `NEXUS_TASK_ID` — task yang sedang dijalankan; dipakai `office_progress` bila argumen `task_id` tidak diberikan.

Model keamanan: bridge hanya berbicara ke service lokal, memakai bearer token yang dibuat server saat start, dan tidak mengembalikan isi file di luar source yang sudah disetujui. Tidak ada kredensial yang dikirim keluar.

## Struktur

```
Broski-Office/
├── ai-creative-team/    # Modul agen kreatif (Claude Code agent team)
├── docs/                # Arsitektur, API, batasan, hasil validasi
├── models/              # Model/skema
├── nexus_addon/         # Addon inti
├── prompts/             # Template prompt
├── scripts/             # Skrip utilitas
├── tests/               # Unit test (python -m unittest discover -s tests -v)
├── visual-backups/      # Backup visual langkah pengembangan
├── web/                 # Frontend web
├── core.py              # Inti state, task, dan memori
├── hermes_console.py    # Bridge konsol Hermes
├── mcp_server.py        # Server MCP (stdio)
├── server.py            # Server HTTP utama (default demo mode)
└── start.sh / start.ps1 # Launcher
```

## Catatan repositori

- `assets/infer_output.mp4` dan `web/infer_output.mp4` (lebih dari 100 MB) tidak disertakan; keduanya output contoh dan dapat diregenerasi.
- `.runtime/` dan `config/office.local.json` berisi state lokal dan kredensial runtime, tidak disertakan.
- `ai-creative-team/` berasal dari repo [bekhruztbx/ai-creative-team](https://github.com/bekhruztbx/ai-creative-team); salinan kerja yang dipakai proyek ini. Lihat [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Lisensi

Lihat [LICENSE](LICENSE).
