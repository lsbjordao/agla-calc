#!/usr/bin/env python3
"""Register the local Electron development build for agla:// on Linux."""
import os
import shutil
import subprocess
from pathlib import Path

desktop = Path(__file__).resolve().parents[1]
electron = desktop / "node_modules" / ".bin" / "electron"
if not electron.is_file() or not (desktop / "web" / "index.html").is_file():
    raise SystemExit("Run npm ci (or npm install) and npm run copy-web in desktop/ first.")
if not shutil.which("xdg-mime"):
    raise SystemExit("Install xdg-utils first.")

def arg(value):
    # Desktop Entry Exec quoting, not shell quoting. Escape literal field codes.
    s = str(value).replace("%", "%%").replace("\\", "\\\\\\\\").replace('"', '\\\\"').replace("$", "\\\\$").replace("\x60", "\\\\\x60")
    return '"' + s + '"'

apps = Path(os.environ.get("XDG_DATA_HOME", Path.home() / ".local/share")) / "applications"
apps.mkdir(parents=True, exist_ok=True)
name = "io.github.lsbjordao.agla-calc.desktop"
entry = apps / name
entry.write_text("\n".join([
    "[Desktop Entry]", "Type=Application", "Name=AGLA Calculator (local)",
    "Exec=" + arg(electron) + " " + arg(desktop) + " %u",
    "Terminal=false", "NoDisplay=true", "MimeType=x-scheme-handler/agla;",
    "Categories=Education;Science;Math;", ""
]), encoding="utf-8")
if shutil.which("update-desktop-database"):
    subprocess.run(["update-desktop-database", str(apps)], check=False)
subprocess.run(["xdg-mime", "default", name, "x-scheme-handler/agla"], check=True)
print("Handler:", subprocess.check_output(["xdg-mime", "query", "default", "x-scheme-handler/agla"], text=True).strip())
print("Registered:", entry)
