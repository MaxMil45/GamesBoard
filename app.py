"""The Windows side of GamesBoard: a full-screen window, a desktop icon and a way past the firewall."""
import base64
import ctypes
import json
import os
import shutil
import subprocess
import sys
import threading
import time
import urllib.request
import webbrowser
from pathlib import Path

ROOT = Path(__file__).resolve().parent
WINDOWS = os.name == "nt"
HIDDEN = 0x08000000 if WINDOWS else 0  # CREATE_NO_WINDOW
HOME = Path.home() / ".gamesboard"
OPEN = HOME / "open.json"  # Which room is running now, so that a second click finds it.
TITLE = "GamesBoard • Game night"
PORTS = "8765-8774,80"

# "ok", "ask" when Windows has no rule yet, "blocked" when it refuses phones, None when nobody knows.
firewall = None
closing = threading.Event()  # Set by the Close button on the TV page.

CHECK = """
$on = @(Get-NetConnectionProfile | ForEach-Object { if ("$($_.NetworkCategory)" -eq 'DomainAuthenticated') { 'Domain' } else { "$($_.NetworkCategory)" } })
$on = @($on | Where-Object { "$((Get-NetFirewallProfile -Name $_).Enabled)" -eq 'True' })
if (!$on) { 'ok'; exit }
$rules = @(Get-NetFirewallApplicationFilter -Program $exe -ErrorAction SilentlyContinue | Get-NetFirewallRule |
  Where-Object { "$($_.Direction)" -eq 'Inbound' -and "$($_.Enabled)" -eq 'True' })
$state = 'ok'
foreach ($p in $on) {
  $here = @($rules | Where-Object { "$($_.Profile)" -eq 'Any' -or "$($_.Profile)" -match $p })
  if ($here | Where-Object { "$($_.Action)" -eq 'Block' }) { $state = 'blocked' }
  elseif (!$here -and $state -eq 'ok') { $state = 'ask' }
}
$state
"""

# Rules that block are switched off, not deleted. Only this program, these ports and this network are let in.
ALLOW = """
Get-NetFirewallApplicationFilter -Program $exe -ErrorAction SilentlyContinue | Get-NetFirewallRule |
  Where-Object { "$($_.Direction)" -eq 'Inbound' -and "$($_.Action)" -eq 'Block' } | Disable-NetFirewallRule
Remove-NetFirewallRule -Name 'GamesBoard-phones' -ErrorAction SilentlyContinue
New-NetFirewallRule -Name 'GamesBoard-phones' -DisplayName 'GamesBoard phones' -Direction Inbound -Action Allow -Program $exe `
  -Protocol TCP -LocalPort 80,'8765-8774' -RemoteAddress LocalSubnet -Profile Any | Out-Null
"""


def quoted(text):
    return "'" + str(text).replace("'", "''") + "'"


def powershell(script, timeout=60):
    packed = base64.b64encode(("$ProgressPreference='SilentlyContinue'\n" + script).encode("utf-16-le")).decode()
    done = subprocess.run(["powershell", "-NoProfile", "-NonInteractive", "-EncodedCommand", packed],
                          capture_output=True, text=True, timeout=timeout, creationflags=HIDDEN)
    return done.stdout.strip()


def check_firewall():
    global firewall
    if not WINDOWS:
        return
    try:
        answer = powershell(f"$exe = {quoted(sys.executable)}\n{CHECK}")
        firewall = answer if answer in ("ok", "ask", "blocked") else None
    except (OSError, subprocess.SubprocessError):
        firewall = None


def open_firewall():
    """Windows asks the person at the laptop first. Saying no changes nothing."""
    if not WINDOWS:
        return
    script = base64.b64encode(f"$exe = {quoted(sys.executable)}\n{ALLOW}".encode("utf-16-le")).decode()
    try:
        powershell("Start-Process powershell -Verb RunAs -Wait -WindowStyle Hidden -ArgumentList "
                   f"'-NoProfile','-EncodedCommand','{script}'", 180)
    except (OSError, subprocess.SubprocessError):
        pass
    check_firewall()


def browser():
    """Edge or Chrome, which can both show a page as a full-screen app."""
    places = [os.environ.get(name) for name in ("ProgramFiles(x86)", "ProgramFiles", "LocalAppData")]
    for tail in ("Microsoft/Edge/Application/msedge.exe", "Google/Chrome/Application/chrome.exe"):
        for place in filter(None, places):
            if (Path(place) / tail).is_file():
                return str(Path(place) / tail)
    for name in ("google-chrome", "chromium", "chromium-browser", "microsoft-edge"):
        if shutil.which(name):
            return shutil.which(name)
    return None


def open_window(url):
    """The game with no tabs or address bar. Sound may start without a click."""
    program = browser()
    if not program:
        webbrowser.open(url)
        return None
    return subprocess.Popen([
        program, f"--app={url}", "--start-fullscreen", f"--user-data-dir={HOME / 'window'}",
        "--no-first-run", "--no-default-browser-check", "--disable-background-mode",
        "--autoplay-policy=no-user-gesture-required", "--disable-features=Translate",
    ])


def raise_window():
    if not WINDOWS:
        return False
    user = ctypes.windll.user32
    user.FindWindowW.restype = ctypes.c_void_p
    window = ctypes.c_void_p(user.FindWindowW(None, TITLE))
    if not window:
        return False
    if user.IsIconic(window):
        user.ShowWindow(window, 9)
    user.SetForegroundWindow(window)
    return True


def close_window(window):
    """Asks politely, so that the browser saves its settings. A page may not close a window it has moved about in."""
    if not window or window.poll() is not None:
        return
    if WINDOWS:
        subprocess.run(["taskkill", "/PID", str(window.pid)], capture_output=True, creationflags=HIDDEN)
    else:
        window.terminate()
    try:
        window.wait(5)
    except subprocess.TimeoutExpired:
        window.terminate()


def reopen():
    """True when a room is already running, with its window brought to the front."""
    try:
        url = json.loads(OPEN.read_text())["tv"]
        with urllib.request.urlopen(url.split("tv#")[0] + "health", timeout=2) as answer:
            if not json.loads(answer.read()).get("ok"):
                return False
    except (OSError, ValueError, KeyError, TypeError):
        return False
    if not raise_window():
        open_window(url)
    return True


def keep_awake(on):
    # Nobody touches the laptop during a game, and the TV must not go dark.
    if WINDOWS:
        ctypes.windll.kernel32.SetThreadExecutionState(ctypes.c_uint(0x80000003 if on else 0x80000000))


def tell(message):
    if WINDOWS:
        ctypes.windll.user32.MessageBoxW(None, message, "GamesBoard", 0x40)
    else:
        print(message)


def run(server, url, last_seen):
    """Shows the room and closes it once its window has gone. last_seen() is when the TV page last called."""
    HOME.mkdir(parents=True, exist_ok=True)
    OPEN.write_text(json.dumps({"tv": url}))
    threading.Thread(target=check_firewall, daemon=True).start()
    threading.Thread(target=server.serve_forever, daemon=True).start()
    keep_awake(True)
    begun = time.monotonic()
    window = open_window(url)
    try:
        while True:
            if closing.wait(1):
                close_window(window)
                break
            if window and window.poll() is None:
                continue
            # A page polls every ten seconds. A browser can also hand the page to a copy of itself and stop.
            now = time.monotonic()
            if now - begun > 40 and now - last_seen() > 15:
                break
    finally:
        keep_awake(False)
        OPEN.unlink(missing_ok=True)
        server.shutdown()


def add_icon():
    """Puts GamesBoard on the desktop once. Someone who deletes the icon does not get it back."""
    done = HOME / "icon"
    if not WINDOWS or done.exists():
        return
    quiet = Path(sys.executable).with_name("pythonw.exe")
    script = f"""
$link = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path ([Environment]::GetFolderPath('Desktop')) 'GamesBoard.lnk'))
$link.TargetPath = {quoted(quiet if quiet.is_file() else sys.executable)}
$link.Arguments = '"' + {quoted(ROOT / "app.py")} + '"'
$link.WorkingDirectory = {quoted(ROOT)}
$link.IconLocation = {quoted(ROOT / "src" / "gamesboard.ico")}
$link.Description = 'Game night on the big screen'
$link.Save()
'made'
"""
    try:
        if powershell(script) == "made":
            HOME.mkdir(parents=True, exist_ok=True)
            done.touch()
    except (OSError, subprocess.SubprocessError):
        pass


def main():
    if reopen():
        return
    # python.exe is the program Windows Firewall already knows, so it runs the room, out of sight.
    program = Path(sys.executable).with_name("python.exe" if WINDOWS else Path(sys.executable).name)
    room = subprocess.Popen([str(program if program.is_file() else sys.executable), str(ROOT / "server.py"), "--app"],
                            cwd=ROOT, creationflags=HIDDEN, stdin=subprocess.DEVNULL,
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    add_icon()
    try:
        if room.wait(4):
            tell("GamesBoard could not start. Restart the laptop and try again.")
    except subprocess.TimeoutExpired:
        pass


if __name__ == "__main__":
    main()
