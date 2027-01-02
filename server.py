"""One local room for a TV host and controllers on a trusted LAN."""
import gzip
import argparse
import ipaddress
import json
import os
import re
import secrets
import socket
import threading
import time
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Condition, Lock
from urllib.parse import parse_qs, unquote, urlsplit

import app

ROOT = Path(__file__).resolve().parent
ROOM = "/" + secrets.token_hex(4) + "/"
HOST_KEY = secrets.token_hex(16)
CODE = str(secrets.randbelow(9000) + 1000)  # Typed on a phone that cannot scan the QR code.
CODE_TRIES = 6  # Wrong codes one phone may send in a minute.
ASSETS = {
    ".js": "application/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json",
    ".webp": "image/webp",
    ".svg": "image/svg+xml",
    ".woff2": "font/woff2",
    ".mp3": "audio/mpeg",
}
changed = Condition()
save_lock = Lock()
count_lock = Lock()
state = {}
state_time = 0
move = None
cheered = {}  # When each phone last sent a cheer, so table talk cannot flood the TV.
acts = []  # Simultaneous actions such as auction bids, oldest first.
acts_boot = secrets.token_hex(4)  # Changes on every server start so a stale ack never drops fresh actions.
acts_taken = 0  # Numbers each queued action so a reloading TV cannot lose unacked actions.
acts_seq = {}  # id(entry) -> sequence number for currently queued entries in acts.
seen_acts = {}  # Recently accepted (token, id) pairs so repeated deliveries count once.
seen_cheers = {}
SEEN_ACTS_MAX = 2000
SEEN_CHEERS_MAX = 200
ACT_ID_RE = re.compile(r"[A-Za-z0-9_-]{1,64}")
moves_taken = 0  # Numbers each accepted move, so the TV can say which one it has handled.


def remember(store, key, limit):
    store[key] = True
    while len(store) > limit:
        store.pop(next(iter(store)))
started = time.monotonic()
host_seen = started  # When the TV page last called.
as_app = False
wrong_codes = {}  # When each phone sent a wrong code, by address.
request_count = 0
lobby = {}
lobby_seq = 0
room_save = None
save_path = None
save_failed = False
released = set()
blocks = {}  # Phones the host released, by token, so that the host can allow them back.
moved = {}  # Seats each phone may still ask for after the host moved it, by token.


def discard_seat_actions(seat):
    """Forget queued input when a seat changes hands. Caller holds changed."""
    global move
    if move and move["seat"] == seat:
        move = None
    for entry in acts:
        if entry["seat"] == seat:
            acts_seq.pop(id(entry), None)
    acts[:] = [entry for entry in acts if entry["seat"] != seat]


def load_save(path):
    try:
        if path.stat().st_size <= 525000:
            record = json.loads(path.read_text(encoding="utf-8"))
            if isinstance(record, dict) and isinstance(record.get("payload"), dict):
                return record
    except FileNotFoundError:
        return None
    except (OSError, ValueError, RecursionError):
        pass
    print("Unable to recover the previous match. Browser saves still work.")
    return None


def flush_save():
    global save_failed
    with save_lock:
        with changed:
            path, record = save_path, room_save
        if path is None:
            save_failed = False
            return True
        temp = path.with_suffix(".tmp")
        try:
            if record is None:
                path.unlink(missing_ok=True)
            else:
                path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
                temp.write_text(json.dumps(record, ensure_ascii=False), encoding="utf-8")
                temp.replace(path)
            save_failed = False
            return True
        except (OSError, UnicodeError):
            if record is not None:
                try:
                    temp.unlink(missing_ok=True)
                except OSError:
                    pass
            if not save_failed:
                print("Unable to update the disk save. Check folder permissions and free space.", flush=True)
            save_failed = True
            return False


ONLINE_SECONDS = 30


def active_players():
    now = time.monotonic()
    return {
        str(seat): {"name": p["name"], "ready": p["ready"], "badge": p["badge"]}
        for seat, p in lobby.items() if now - p["seen"] < ONLINE_SECONDS
    }


def valid_state(data):
    controls = data.get("controls")
    seats = data.get("seats", 0)
    if not (isinstance(controls, list) and len(controls) <= 150 and
            type(data.get("id")) is int and type(data.get("since", 0)) is int and isinstance(data.get("title"), str)
            and len(data["title"]) <= 80 and type(data.get("seat")) is int
            and 0 <= data["seat"] <= 12 and type(seats) is int and 0 <= seats <= 12):
        return False
    for key in ("winners", "noCheer", "covered"):
        if key in data:
            items = data[key]
            if not (isinstance(items, list) and len(items) <= 12 and all(type(n) is int and 1 <= n <= 12 for n in items)):
                return False
    sides = data.get("sides", [])
    if not (isinstance(sides, list) and len(sides) <= 12 and all(isinstance(side, str) and len(side) <= 20 for side in sides)):
        return False
    names = data.get("names", [])
    if not (isinstance(names, list) and len(names) <= 12 and all(isinstance(name, str) and len(name) <= 24 for name in names)):
        return False
    night = data.get("night", [])
    if not (isinstance(night, list) and len(night) <= 12 and all(
            isinstance(row, list) and len(row) == 2 and isinstance(row[0], str) and len(row[0]) <= 40
            and type(row[1]) is int and row[1] >= 0 for row in night)):
        return False
    awards = data.get("awards", [])
    if not (isinstance(awards, list) and len(awards) <= 5 and all(
            isinstance(row, list) and len(row) == 2 and isinstance(row[0], str) and len(row[0]) <= 60
            and isinstance(row[1], list) and len(row[1]) <= 12 and all(isinstance(name, str) and len(name) <= 40 for name in row[1])
            for row in awards)):
        return False
    # What just happened, while everybody is reading it.
    beat = data.get("beat", {})
    if not isinstance(beat, dict) or beat and not (
            isinstance(beat.get("lines"), list) and len(beat["lines"]) <= 3
            and all(isinstance(line, str) and len(line) <= 400 for line in beat["lines"])
            and all(isinstance(beat.get(key, ""), str) and len(beat.get(key, "")) <= 200 for key in ("who", "color", "icon", "next", "nextColor"))
            and all(type(beat.get(key)) is int and beat[key] >= 0 for key in ("total", "left"))):
        return False
    # "open" lists what each seat may do right now, whoever's turn it is.
    allowed = data.get("open", {})
    if not isinstance(allowed, dict) or len(allowed) > 12 or not all(
            isinstance(seat, str) and seat.isdigit() and 1 <= int(seat) <= 12
            and isinstance(kinds, list) and len(kinds) <= 16
            and all(isinstance(k, str) and len(k) <= 24 for k in kinds) for seat, kinds in allowed.items()):
        return False
    return all(
        isinstance(c, dict) and type(c.get("i")) is int and c["i"] >= 0 and
        isinstance(c.get("label"), str) and len(c["label"]) <= 300 and
        type(c.get("off")) is bool for c in controls
    )


class RoomServer(ThreadingHTTPServer):
    # Each phone can open concurrent lobby, action and long-poll connections.
    request_queue_size = 64
    # Windows would let two rooms share one port, and phones would then reach the wrong one.
    allow_reuse_address = os.name != "nt"

    def server_bind(self):
        if os.name == "nt":
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()


# What a phone shows when somebody types the short address.
DOOR = """<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>GamesBoard</title><style>
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0f2730;color:#f6efdc;font:18px system-ui,sans-serif;text-align:center}
form{padding:24px;width:100%;max-width:320px;box-sizing:border-box}h1{font-size:26px;margin:0 0 8px}p{margin:0 0 20px;min-height:1.4em}
input{width:100%;box-sizing:border-box;padding:14px;border:0;border-radius:14px;font:700 40px system-ui,sans-serif;letter-spacing:.3em;text-align:center;color:#14272e;background:#f6efdc}
button{width:100%;margin-top:14px;padding:16px;border:0;border-radius:14px;font:700 20px system-ui,sans-serif;background:#ffc84a;color:#14272e}
</style><form action="/join"><h1>Join the game</h1><p role="status">NOTE</p>
<input name="code" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off" aria-label="Code on the TV" required autofocus>
<button>Join</button></form></html>"""


class Door(BaseHTTPRequestHandler):
    """The short address. It asks for the code on the TV and sends the phone on to the room."""
    timeout = 20
    room_port = 8765

    def log_message(self, *args):
        pass

    def do_GET(self):
        knock(self, self.room_port)


def knock(request, port):
    url = urlsplit(request.path)
    if url.path not in ("/", "/join"):
        return request.send_error(404)
    note, status = "Type the 4 numbers shown on the TV.", 200
    phone, now = request.client_address[0], time.monotonic()
    if url.path == "/join":
        with count_lock:
            if len(wrong_codes) > 128:
                for addr in [k for k, v in wrong_codes.items() if not v or now - v[-1] >= 60]:
                    del wrong_codes[addr]
            tries = wrong_codes[phone] = [t for t in wrong_codes.get(phone, []) if now - t < 60]
            typed = parse_qs(url.query).get("code", [""])[0]
            if len(tries) >= CODE_TRIES:
                note, status = "Too many tries. Wait a minute, then type it again.", 429
            elif secrets.compare_digest(typed.encode(), CODE.encode()):
                wrong_codes.pop(phone, None)
                status = 303
            else:
                tries.append(now)
                note, status = "That is not the code. Look at the TV and try again.", 403
    body = DOOR.replace("NOTE", note).encode()
    try:
        request.send_response(status)
        if status == 303:
            # Always the same address, because a phone keeps its seat by address.
            request.send_header("Location", f"http://{request.connection.getsockname()[0]}:{port}{ROOM}")
        request.send_header("Content-Type", "text/html; charset=utf-8")
        request.send_header("Content-Length", str(len(body)))
        request.send_header("Cache-Control", "no-store")
        request.end_headers()
        request.wfile.write(body)
    except (ConnectionError, TimeoutError, BrokenPipeError):
        pass


class DoorServer(RoomServer):
    daemon_threads = True


door_open = False


# A TV on weak Wi-Fi fetches the pages, scripts and fonts here. Each is packed once and kept.
packed = {}


def pack(path):
    """A file's bytes, squeezed when that helps, and a mark that changes when the file does."""
    stat = path.stat()
    mark = f'"{stat.st_mtime_ns:x}-{stat.st_size:x}"'
    known = packed.get(path)
    if known is None or known[0] != mark:
        body = path.read_bytes()
        small = gzip.compress(body, 6) if len(body) > 1000 and path.suffix not in (".woff2", ".mp3") else body
        known = packed[path] = (mark, body, small if len(small) < len(body) * .9 else None)
    return known


class Relay(BaseHTTPRequestHandler):
    timeout = 20

    def log_message(self, *args):
        pass

    def reply(self, value=None, status=200, mime="application/json", extra_headers=None):
        body = b"" if value is None else value if isinstance(value, bytes) else json.dumps(value).encode()
        try:
            self.send_response(status)
            self.send_header("Content-Type", mime)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("Referrer-Policy", "no-referrer")
            self.send_header("X-Content-Type-Options", "nosniff")
            for k, v in (extra_headers or {}).items():
                self.send_header(k, v)
            self.end_headers()
            self.wfile.write(body)
            return True
        except (ConnectionError, TimeoutError, BrokenPipeError):
            return False  # A controller can cancel a long poll when changing seats.

    def reply_file(self, path, mime):
        """Scripts and pages may be kept by the browser, which asks each time whether they changed."""
        mark, body, small = pack(path)
        squeezed = small is not None and "gzip" in self.headers.get("Accept-Encoding", "")
        fresh = self.headers.get("If-None-Match") == mark
        # iPhones only play sound that can be asked for in pieces.
        part = re.fullmatch(r"bytes=(\d+)-(\d*)", self.headers.get("Range", "")) if path.suffix == ".mp3" else None
        size = len(body)
        first, last = (int(part[1]), min(int(part[2] or size), size - 1)) if part else (0, size - 1)
        part = part and first <= last
        body = b"" if fresh else small if squeezed else body[first:last + 1] if part else body
        try:
            self.send_response(304 if fresh else 206 if part else 200)
            self.send_header("Content-Type", mime)
            if path.suffix == ".mp3":
                self.send_header("Accept-Ranges", "bytes")
                if part and not fresh:
                    self.send_header("Content-Range", f"bytes {first}-{last}/{size}")
            if not fresh:
                self.send_header("Content-Length", str(len(body)))
                if squeezed:
                    self.send_header("Content-Encoding", "gzip")
            self.send_header("ETag", mark)
            self.send_header("Vary", "Accept-Encoding")
            self.send_header("Cache-Control", "no-cache")
            self.send_header("Referrer-Policy", "no-referrer")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.end_headers()
            self.wfile.write(body)
        except (ConnectionError, TimeoutError, BrokenPipeError):
            pass

    def host(self):
        global host_seen
        known = secrets.compare_digest(self.headers.get("X-Host", "").encode(), HOST_KEY.encode())
        if known:
            host_seen = time.monotonic()
        return known

    def owns(self, seat):
        return seat in lobby and secrets.compare_digest(
            self.headers.get("X-Player", "").encode(), lobby[seat]["token"].encode()
        )

    def new_seat(self, seat):
        # Where a phone sits now, if the host moved it off the seat it is asking for.
        if seat not in moved.get(self.headers.get("X-Player", ""), ()):
            return 0
        return next((n for n in lobby if self.owns(n)), 0)

    def do_GET(self):
        global request_count
        with count_lock:
            request_count += 1
            requests_seen = request_count
        url = urlsplit(self.path)
        if url.path in ("/", "/join"):
            return knock(self, self.server.server_port)
        if url.path == ROOM + "network":
            if not self.host():
                return self.reply(status=403)
            # A room that only this computer can reach has no address to give to phones.
            shared = self.server.server_address[0] in ("", "0.0.0.0")
            return self.reply({
                "addresses": local_addresses() if shared else [], "port": self.server.server_port,
                "door": door_open, "code": CODE, "firewall": app.firewall, "app": as_app,
            })
        if url.path == ROOM + "health":
            return self.reply({
                "ok": True, "room": ROOM.strip("/"), "players": 12,
                "uptime": round(time.monotonic() - started), "requests": requests_seen,
            })
        if url.path in (ROOM, ROOM + "tv"):
            page = "phone.html" if url.path == ROOM else "index.html"
            return self.reply_file(ROOT / page, "text/html; charset=utf-8")
        if url.path.startswith(ROOM + "src/"):
            try:
                target = (ROOT / unquote(url.path[len(ROOM):])).resolve()
                target.relative_to(ROOT / "src")
                if target.is_file() and target.suffix in ASSETS:
                    return self.reply_file(target, ASSETS[target.suffix])
            except (OSError, ValueError):
                pass
            return self.reply(status=404)
        if url.path in (ROOM + "moves", ROOM + "acts", ROOM + "save", ROOM + "seats") and not self.host():
            return self.reply(status=403)
        query = parse_qs(url.query)
        wait = 10 if query.get("wait") == ["1"] else 0
        if url.path == ROOM + "moves":
            with changed:
                changed.wait_for(lambda: move is not None, wait)
                result = move
            # Keep the move until the TV acknowledges it by publishing a new view.
            return self.reply(result, 200 if result else 204)
        if url.path == ROOM + "acts":
            ack = None
            if "ack" in query:
                try:
                    ack = int(query["ack"][0])
                except ValueError:
                    return self.reply(status=400)
                boot = query.get("boot", [None])[0]
                # A TV that outlived a server restart sends a stale boot token; never drop fresh actions for it.
                if boot is not None and boot != acts_boot:
                    ack = 0
            with changed:
                if ack is not None:
                    kept = [e for e in acts if acts_seq.get(id(e), 0) > ack]
                    if len(kept) != len(acts):
                        dropped = {id(e) for e in acts} - {id(e) for e in kept}
                        for key in dropped:
                            acts_seq.pop(key, None)
                        acts[:] = kept
                changed.wait_for(lambda: acts, wait)
                result = acts[:]
                if ack is not None:
                    seq = max((acts_seq.get(id(e), 0) for e in result), default=0)
                    extra = {"X-Acts-Seq": str(seq), "X-Acts-Boot": acts_boot} if result else {"X-Acts-Boot": acts_boot}
                else:
                    claims = {e["seat"]: lobby[e["seat"]]["claim"] for e in result}
                    acts[:] = []
                    extra = None
            sent = self.reply(result, 200 if result else 204, extra_headers=extra)
            if not sent and ack is None and result:
                with changed:
                    # A seat can change hands while the legacy TV response is in flight.
                    retry = []
                    for e in result:
                        seat = e["seat"]
                        if id(e) in acts_seq and seat in lobby and lobby[seat]["claim"] == claims[seat]:
                            retry.append(e)
                        else:
                            acts_seq.pop(id(e), None)
                    acts[:0] = retry
                    changed.notify_all()
            elif sent and ack is None and result:
                with changed:
                    for e in result:
                        acts_seq.pop(id(e), None)
            return
        if url.path == ROOM + "seats":
            with changed:
                now = time.monotonic()
                active = active_players()
                seats = [{"seat": n, "name": p["name"], "claim": p["claim"],
                          "order": p.get("order", n),
                          "online": str(n) in active,
                          "away": round(max(0, now - p["seen"]), 1)} for n, p in sorted(lobby.items())]
            return self.reply(seats)
        if url.path == ROOM + "blocked":
            if not self.host():
                return self.reply(status=403)
            with changed:
                sitting = {p["token"] for p in lobby.values()}
                away = [b for token, b in blocks.items() if token not in sitting]
            return self.reply(away)
        if url.path == ROOM + "lobby":
            token = (query.get("token", [""])[0] or self.headers.get("X-GamesBoard-Token")
                     or self.headers.get("X-Player") or "")
            with changed:
                active = active_players()
                held = sorted(lobby)
                mine = next((n for n, p in lobby.items() if token and p["token"] == token), 0)
                blocked = sorted(s for s, t in released if token and t == token)
            payload = {
                "room": ROOM.strip("/"), "players": active,
                "ready": sum(player["ready"] for player in active.values()),
                # Seats kept for a phone that dropped off are not free, though nobody is there.
                "held": held,
            }
            if token:
                payload["blocked"] = blocked
                payload["seat"] = mine
            return self.reply(payload)
        if url.path == ROOM + "save":
            with changed:
                saved = room_save
                extra = {"X-Save-Ok": "0" if save_failed else "1"}
            return self.reply(saved, extra_headers=extra)
        if url.path == ROOM + "state":
            try:
                seat = int(query.get("seat", ["0"])[0])
            except ValueError:
                return self.reply(status=400)
            with changed:
                fresh = changed.wait_for(
                    lambda: (seat, self.headers.get("X-Player")) in released or self.new_seat(seat) or
                    (bool(state) and query.get("last") != [str(state["id"])]), wait
                )
                if (seat, self.headers.get("X-Player")) in released:
                    return self.reply(status=403)
                if self.new_seat(seat):
                    return self.reply(status=409)
                view = None
                if fresh:
                    owner = self.owns(seat)
                    active_seats = state.get("seats", 0)
                    playing = not active_seats or seat <= active_seats
                    view = {k: state[k] for k in ("title", "seat", "id")}
                    view["seats"] = active_seats
                    view["headline"] = str(state.get("headline", ""))[:200]
                    # Lets a phone that reconnects place a running clock correctly.
                    view["age"] = round((time.monotonic() - state_time) * 1000)
                    is_covered = seat in state.get("covered", [])
                    view["controls"] = state["controls"] if owner and playing and not is_covered and state["seat"] in (0, seat) else []
                    # Tonight's score is for everyone, players and watchers alike.
                    view["night"] = state.get("night", [])
                    if state.get("beat"):
                        view["beat"] = state["beat"]
                    # Which team each seat is on, for phones that are choosing one.
                    view["sides"] = state.get("sides", [])
                    if "names" in state:
                        view["names"] = state["names"]
                    if "awards" in state:
                        view["awards"] = state["awards"]
                    if "winners" in state:
                        view["winners"] = state["winners"]
                    if "noCheer" in state:
                        view["noCheer"] = state["noCheer"]
                    if "covered" in state:
                        view["covered"] = state["covered"]
                    view["dashboard"] = state.get("dashboards", {}).get(str(seat)) if owner and playing and not is_covered else None
            return self.reply(view, 200 if view else 204)
        self.reply(status=404)

    def do_POST(self):
        origin = self.headers.get("Origin")
        if origin and origin != "http://" + self.headers.get("Host", ""):
            return self.reply(status=403)
        if self.path in (ROOM + "state", ROOM + "save", ROOM + "release", ROOM + "allow", ROOM + "seats", ROOM + "firewall", ROOM + "close") and not self.host():
            return self.reply(status=403)
        if self.path == ROOM + "close":
            self.rfile.read(2)
            if as_app:
                app.closing.set()
            return self.reply(status=204 if as_app else 409)
        if self.path == ROOM + "firewall":
            # Windows shows its question on the laptop, so only the laptop may ask for it.
            if self.client_address[0] not in ("127.0.0.1", self.connection.getsockname()[0]):
                return self.reply(status=403)
            self.rfile.read(2)
            app.open_firewall()
            return self.reply({"firewall": app.firewall})
        save_dirty = False
        max_bytes = 524288 if self.path in (ROOM + "state", ROOM + "save") else 4096
        try:
            length = int(self.headers["Content-Length"])
            if not 0 < length <= max_bytes:
                raise ValueError
            data = json.loads(self.rfile.read(length))
            if not isinstance(data, dict):
                raise ValueError
            with changed:
                status, save_dirty = self.update(data)
        except (ConnectionError, TimeoutError, BrokenPipeError):
            return
        except (ValueError, TypeError, KeyError, RecursionError):
            status = 400
        extra = None
        if save_dirty:
            ok = flush_save()
            extra = {"X-Save-Ok": "1" if ok else "0"}
        self.reply(status=status, extra_headers=extra)

    def update(self, data):
        global state, state_time, move, room_save, moves_taken, acts_taken, lobby_seq
        save_dirty = False
        if self.path == ROOM + "state":
            if not valid_state(data) or not isinstance(data.get("dashboards", {}), dict):
                return 400, False
            if state and data["id"] <= state["id"]:
                return (204 if state == data else 409), False
            # A redraw that leaves the buttons as they were must not swallow a tap still on its way.
            if move and (move["id"] < data.get("since", data["id"]) or data.get("ack") == move["n"]):
                move = None
            state, state_time = data, time.monotonic()
            if state.get("completed") is True:
                # Invalidate outstanding game input, including a legacy delivery in flight.
                move = None
                acts.clear()
                acts_seq.clear()
                room_save = None
                save_dirty = True
            changed.notify_all()
        elif self.path == ROOM + "release":
            seat = data.get("seat")
            if type(seat) is not int or seat not in lobby or data.get("claim") != lobby[seat]["claim"]:
                return 409, False
            entry = lobby.pop(seat)
            token = entry["token"]
            blocks[token] = {"id": entry["claim"], "name": entry["name"]}
            # A sleeping phone may still ask for the seat it had before the host moved it.
            released.update((n, token) for n in (seat, *moved.pop(token, ())))
            discard_seat_actions(seat)
            changed.notify_all()
        elif self.path == ROOM + "allow":
            # One phone, or everyone when a new match starts.
            allowed = {token for token, b in blocks.items() if data.get("id") in (None, b["id"])}
            released.difference_update([block for block in released if block[1] in allowed])
            for token in allowed:
                del blocks[token]
        elif self.path == ROOM + "seats":
            # Snapshot first: a permutation may include cycles. Reject stale line-ups.
            original = dict(lobby)
            if "order" in data:
                order = data["order"]
                if (not isinstance(order, list) or len(order) > 12 or
                        any(type(n) is not int or not 0 <= n <= 12 for n in order) or
                        sorted(n for n in order if n) != sorted(original) or
                        data.get("claims") != [original[n]["claim"] for n in sorted(original)]):
                    return 409, False
            else:
                order = sorted(original)
            lobby.clear()
            for new, old in enumerate(order, 1):
                if not old:
                    continue
                lobby[new] = original[old]
                if new != old:
                    token = lobby[new]["token"]
                    moved.setdefault(token, set()).add(old)
                    moved[token].discard(new)
                    released.discard((new, token))
                    discard_seat_actions(old)
            changed.notify_all()
        elif self.path == ROOM + "lobby":
            seat = data.get("seat")
            name = data.get("name")
            token = self.headers.get("X-Player", "")
            badge = data.get("badge", 0)
            if (type(seat) is not int or not 0 <= seat <= 12 or
                    not isinstance(name, str) or not 0 < len(name.strip()) <= 24 or
                    type(badge) is not int or not 0 <= badge < 6 or
                    len(token) != 32 or not token.isalnum()):
                return 400, False
            # A phone that has not heard about its new seat yet still names the old one.
            current = self.new_seat(seat)
            if current:
                seat = current
            else:
                moved.pop(token, None)
            # A heartbeat from the old phone must not reclaim a released seat.
            if (seat, token) in released:
                return 403, False
            if seat in lobby and not self.owns(seat):
                return 409, False
            moved_from = None
            for previous in list(lobby):
                if previous != seat and self.owns(previous):
                    moved_from = lobby.pop(previous)
                    discard_seat_actions(previous)
                    changed.notify_all()
            if seat:
                old = lobby.get(seat) or moved_from
                raw_name = name.strip()
                name_key = " ".join(raw_name.split()).casefold()
                old_key = " ".join(old["name"].split()).casefold() if old else None
                if old and old_key == name_key and "order" in old:
                    order = old["order"]
                else:
                    lobby_seq += 1
                    order = lobby_seq
                lobby[seat] = {
                    "claim": old["claim"] if old else secrets.token_hex(8),
                    "name": raw_name, "token": token, "badge": badge,
                    "ready": data.get("ready") is True, "seen": time.monotonic(),
                    "order": order,
                }
        elif self.path == ROOM + "save":
            if not isinstance(data.get("payload"), dict):
                return 400, False
            room_save = {"saved": time.time(), "payload": data["payload"]}
            save_dirty = True
        elif self.path == ROOM + "moves":
            seat = data.get("seat")
            index = data.get("i")
            if type(seat) is not int or not self.owns(seat):
                return 403, False
            if state.get("seats", 0) > 0 and seat > state["seats"]:
                return 403, False
            if seat in state.get("covered", []):
                return 409, False
            if (move or not state or state.get("completed") or type(data.get("id")) is not int
                    or not state.get("since", state["id"]) <= data["id"] <= state["id"]
                    or type(index) is not int or state["seat"] not in (0, seat)
                    or not any(c["i"] == index and not c["off"] for c in state["controls"])):
                return 409, False
            moves_taken += 1
            move = {"i": index, "seat": seat, "id": data["id"], "n": moves_taken}
            changed.notify_all()
        elif self.path == ROOM + "acts":
            seat, kind, value = data.get("seat"), data.get("kind"), data.get("value")
            if type(seat) is not int or not self.owns(seat):
                return 403, False
            # Optional message id lets retries and late copies count once; older phones omit it.
            act_id = None
            if "id" in data:
                act_id = data["id"]
                if not (isinstance(act_id, str) and ACT_ID_RE.fullmatch(act_id)):
                    return 400, False
            # A value is one whole number, or a short list of them for a trade.
            parts = value if isinstance(value, list) else [] if value is None else [value]
            if len(parts) > 96 or not all(type(n) is int and 0 <= n < 10**8 for n in parts):
                return 400, False
            token = lobby[seat]["token"]
            if kind == "cheer":
                # Table talk is always open, whoever's turn it is, and never uses up a player's real actions.
                if type(value) is not int or value > 5:
                    return 400, False
                if act_id is not None and (token, act_id) in seen_cheers:
                    return 204, False
                now = time.monotonic()
                if now - cheered.get(token, -1) < .7 or any(a["seat"] == seat and a["kind"] == kind for a in acts):
                    return 429, False
                cheered[token] = now
                if act_id is not None:
                    remember(seen_cheers, (token, act_id), SEEN_CHEERS_MAX)
                entry = {"seat": seat, "kind": kind, "value": value}
                if act_id is not None:
                    entry["id"] = act_id
                acts_taken += 1
                acts_seq[id(entry)] = acts_taken
                acts.append(entry)
                changed.notify_all()
                return 204, False
            if act_id is not None and (token, act_id) in seen_acts:
                return 204, False
            if state.get("completed") or seat in state.get("covered", []):
                return 409, False
            if kind not in state.get("open", {}).get(str(seat), []):
                return 409, False
            if sum(act["seat"] == seat and act["kind"] != "cheer" for act in acts) >= 3:
                return 429, False
            if act_id is not None:
                remember(seen_acts, (token, act_id), SEEN_ACTS_MAX)
            entry = {"seat": seat, "kind": kind, "value": value}
            if act_id is not None:
                entry["id"] = act_id
            acts_taken += 1
            acts_seq[id(entry)] = acts_taken
            acts.append(entry)
            changed.notify_all()
        else:
            return 404, False
        return 204, save_dirty


def local_addresses():
    primary = None
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as probe:
            probe.connect(("192.0.2.1", 80))
            candidate = probe.getsockname()[0]
            addr = ipaddress.ip_address(candidate)
            if addr.is_private and not addr.is_loopback and not addr.is_link_local:
                primary = candidate
    except (OSError, ValueError):
        pass
    try:
        addresses = socket.gethostbyname_ex(socket.gethostname())[2]
    except OSError:
        addresses = []
    ips = []
    for ip in ([primary] if primary else []) + list(addresses):
        try:
            addr = ipaddress.ip_address(ip)
        except ValueError:
            continue
        if addr.is_private and not addr.is_loopback and not addr.is_link_local:
            ips.append(ip)
    return sorted(set(ips), key=lambda ip: (ip != primary, not ip.startswith("192.168."), ip))


def main():
    global save_path, room_save, door_open, as_app
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--open", action="store_true", help="open the host display automatically")
    parser.add_argument("--app", action="store_true", help="open a full-screen window and stop when it closes")
    args = parser.parse_args()
    for port in range(8765, 8775):
        try:
            server = RoomServer(("", port), Relay)
            break
        except OSError as error:
            problem = error
    else:
        parser.exit(1, f"Cannot open a port from 8765 to 8774.\n{problem}\n")
    Door.room_port = port
    try:
        door = DoorServer(("", 80), Door)
        threading.Thread(target=door.serve_forever, daemon=True).start()
        door_open = True
    except OSError:
        pass  # Something else answers on port 80. Phones type the longer address.
    with server:
        save_path = Path.home() / ".gamesboard" / "match.json"
        room_save = load_save(save_path)
        ips = local_addresses()
        if not ips:
            print("No LAN found. Connect to home Wi-Fi and restart to use phones.")
            ips = ["127.0.0.1"]
        print("GamesBoard  |  Keep the TV link private. Press Ctrl+C to close the room.")
        for i, address in enumerate(ips):
            base = f"http://{address}:{port}{ROOM}"
            tv = f"{base}tv#{HOST_KEY}"
            print(f"TV or laptop: {tv}\nPhones:       {base}", flush=True)
            if not i and args.open:
                webbrowser.open(tv)
        try:
            if args.app:
                as_app = True
                # This computer's own address keeps working when the Wi-Fi drops or changes.
                return app.run(server, f"http://127.0.0.1:{port}{ROOM}tv#{HOST_KEY}", lambda: host_seen)
            server.serve_forever()
        except KeyboardInterrupt:
            print("Room closed.")


if __name__ == "__main__":
    main()
