"""Local GamesBoard relay for one shared display on a trusted home network."""
import json
import secrets
import socket
import time
from threading import Lock
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit

ROOT = Path(__file__).parent
ROOM = "/" + secrets.token_hex(3) + "/"
lock = Lock()
state = {}
move = None
started = time.time()
request_count = 0
lobby = {}
room_save = None


class Relay(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def reply(self, value=None, status=200, mime="application/json"):
        body = b"" if value is None else value if isinstance(value, bytes) else json.dumps(value).encode()
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        global move, request_count
        request_count += 1
        url = urlsplit(self.path)
        if url.path == ROOM + "health":
            return self.reply({
                "ok": True,
                "room": ROOM.strip("/"),
                "players": 12,
                "uptime": round(time.time() - started),
                "requests": request_count,
            })
        if url.path in (ROOM, ROOM + "tv"):
            page = "phone.html" if url.path == ROOM else "index.html"
            return self.reply((ROOT / page).read_bytes(), mime="text/html; charset=utf-8")
        if url.path.startswith(ROOM + "src/"):
            relative = unquote(url.path[len(ROOM):])
            target = (ROOT / relative).resolve()
            try:
                target.relative_to(ROOT.resolve())
            except ValueError:
                return self.reply(status=404)
            if target.is_file() and target.suffix in (".js", ".json"):
                mime = "application/javascript; charset=utf-8" if target.suffix == ".js" else "application/json"
                return self.reply(target.read_bytes(), mime=mime)
            return self.reply(status=404)
        if url.path == ROOM + "moves":
            with lock:
                result, move = move, None
            return self.reply(result, 200 if result else 204)
        if url.path == ROOM + "lobby":
            now = time.time()
            active = {
                str(seat): {
                    "name": player["name"],
                    "ready": player["ready"],
                }
                for seat, player in lobby.items()
                if now - player["seen"] < 30
            }
            return self.reply({
                "room": ROOM.strip("/"),
                "players": active,
                "ready": sum(1 for player in active.values() if player["ready"]),
            })
        if url.path == ROOM + "save":
            return self.reply(room_save)
        if url.path == ROOM + "state":
            query = parse_qs(url.query)
            if not state or query.get("last") == [str(state["id"])]:
                return self.reply(status=204)
            return self.reply(state if query.get("seat") == ["1"] else dict(state, secret=[]))
        self.reply(status=404)

    def do_POST(self):
        global state, move
        origin = self.headers.get("Origin")
        if origin and origin != "http://" + self.headers.get("Host", ""):
            return self.reply(status=403)
        try:
            length = int(self.headers["Content-Length"])
            if not 0 < length < 65536:
                raise ValueError
            data = json.loads(self.rfile.read(length))
            with lock:
                return self.update(data)
        except (ValueError, TypeError, KeyError):
            return self.reply(status=400)

    def update(self, data):
        global state, move, lobby, room_save
        if self.path == ROOM + "state":
            if not isinstance(data, dict):
                raise ValueError
            if not isinstance(data["controls"], list) or not isinstance(data["id"], int):
                raise ValueError
            if len(data["controls"]) > 100:
                raise ValueError
            if not isinstance(data["title"], str) or len(data["title"]) > 80:
                raise ValueError
            if not isinstance(data["seat"], int) or not 0 <= data["seat"] <= 12:
                raise ValueError
            for control in data["controls"]:
                if not isinstance(control, dict):
                    raise ValueError
                if not isinstance(control.get("i"), int) or not isinstance(control.get("label"), str):
                    raise ValueError
                if not isinstance(control.get("off"), bool) or len(control["label"]) > 200:
                    raise ValueError
            state, move = data, None
        elif self.path == ROOM + "lobby":
            seat = data.get("seat")
            name = data.get("name")
            token = data.get("token")
            if (not isinstance(seat, int) or not 1 <= seat <= 12 or
                    not isinstance(name, str) or not 0 < len(name.strip()) <= 24 or
                    not isinstance(token, str) or len(token) != 32):
                return self.reply(status=400)
            lobby[str(seat)] = {
                "name": name.strip(),
                "token": token,
                "ready": bool(data.get("ready")),
                "seen": time.time(),
            }
        elif self.path == ROOM + "save":
            if not isinstance(data, dict):
                return self.reply(status=400)
            if not isinstance(data.get("payload"), dict):
                return self.reply(status=400)
            room_save = {
                "saved": time.time(),
                "payload": data["payload"],
            }
        elif self.path == ROOM + "moves":
            if not isinstance(data, dict):
                return self.reply(status=400)
            seat = data.get("seat")
            index = data.get("i")
            if (move or data.get("id") != state.get("id") or
                    not isinstance(seat, int) or not 0 <= seat <= 12 or
                    not isinstance(index, int) or
                    state["seat"] not in (0, seat) or
                    not any(c["i"] == index and not c["off"] for c in state["controls"])):
                return self.reply(status=409)
            move = data
        else:
            return self.reply(status=404)
        self.reply(status=204)


if __name__ == "__main__":
    server = ThreadingHTTPServer(("", 8765), Relay)
    addresses = socket.gethostbyname_ex(socket.gethostname())[2] or ["127.0.0.1"]
    for address in sorted(addresses, key=lambda ip: not ip.startswith("192.168.")):
        base = f"http://{address}:8765{ROOM}"
        print(f"TV or laptop: {base}tv\nPhones:       {base}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        server.server_close()
