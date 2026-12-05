#!/bin/bash
# prune.sh - pemeliharaan rutin Nexus Office (aman dijalankan berulang).
# Tidak menyentuh web/, config/, core.py, server.py, atau DB office.db selain checkpoint.
set -u

echo "[1/4] cache & log profil agen"
for p in /root/.hermes/profiles/office-*; do
  rm -rf "$p/lsp" "$p/cache" "$p/logs" "$p/audio_cache" "$p/image_cache" 2>/dev/null
done

echo "[2/4] snapshot web lama (sisakan 1 terbaru)"
ls -1dt /root/swaps/web-before-* 2>/dev/null | tail -n +2 | xargs -r rm -rf

echo "[3/4] run office lebih tua dari 7 hari"
find /root/nexus-office/.runtime/runs -mindepth 1 -maxdepth 1 -type d -mtime +7 -exec rm -rf {} + 2>/dev/null

echo "[4/4] rapikan SQLite"
python3 - <<'PY'
import sqlite3
try:
    c = sqlite3.connect("/root/nexus-office/.runtime/office.db")
    c.execute("PRAGMA wal_checkpoint(TRUNCATE)"); c.execute("VACUUM"); c.close()
    print("  office.db dirapikan")
except Exception as e:
    print("  skip:", e)
PY

echo "selesai"
df -h / | tail -1
