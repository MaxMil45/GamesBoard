"""One local room for a TV host and controllers on a trusted LAN."""
import argparse
import ipaddress
import json
import secrets
import socket
import time
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Condition
from urllib.parse import parse_qs, unquote, urlsplit

ROOT = Path(__file__).resolve().parent
ROOM = "/" + secrets.token_hex(4) + "/"
HOST_KEY = secrets.token_hex(16)
ASSETS = {
    ".js": "application/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json",
    ".webp": "image/webp",
    ".svg": "image/svg+xml",
    ".woff2": "font/woff2",
}
changed = Condition()
state = {}
state_time = 0
move = None
acts = []  # Simultaneous actions such as auction bids, oldest first.
moves_taken = 0  # Numbers each accepted move, so the TV can say which one it has handled.
started = time.monotonic()
request_count = 0
lobby = {}
room_save = None
save_path = None
released = set()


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


def store_save(record):
    global room_save
    room_save = record
    if save_path is None:
        return
    try:
        if record is None:
            save_path.unlink(missing_ok=True)
        else:
            save_path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
            temp = save_path.with_suffix(".tmp")
            temp.write_text(json.dumps(record, ensure_ascii=False), encoding="utf-8")
            temp.replace(save_path)
    except (OSError, UnicodeError):
        print("Unable to update the disk save. Check folder permissions and free space.")


def active_players():
    now = time.monotonic()
    return {
        str(seat): {"name": p["name"], "ready": p["ready"], "badge": p["badge"]}
        for seat, p in lobby.items() if now - p["seen"] < 30
    }


def valid_state(data):
    controls = data.get("controls")
    if not (isinstance(controls, list) and len(controls) <= 150 and
            type(data.get("id")) is int and type(data.get("since", 0)) is int and isinstance(data.get("title"), str)
            and len(data["title"]) <= 80 and type(data.get("seat")) is int
            and 0 <= data["seat"] <= 12):
        return False
    # "open" lists what each seat may do right now, whoever's turn it is.
    allowed = data.get("open", {})
    if not isinstance(allowed, dict) or not all(
            isinstance(kinds, list) and all(isinstance(k, str) for k in kinds) for kinds in allowed.values()):
        return False
    return all(
        isinstance(c, dict) and type(c.get("i")) is int and c["i"] >= 0 and
        isinstance(c.get("label"), str) and len(c["label"]) <= 300 and
        type(c.get("off")) is bool for c in controls
    )


class RoomServer(ThreadingHTTPServer):
    # Each phone can open concurrent lobby, action and long-poll connections.
    request_queue_size = 64


class Relay(BaseHTTPRequestHandler):
    timeout = 20

    def log_message(self, *args):
        pass

    def reply(self, value=None, status=200, mime="application/json"):
        body = b"" if value is None else value if isinstance(value, bytes) else json.dumps(value).encode()
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        try:
            self.wfile.write(body)
        except ConnectionError:
            pass  # A controller can cancel a long poll when changing seats.

    def host(self):
        return secrets.compare_digest(self.headers.get("X-Host", "").encode(), HOST_KEY.encode())

    def owns(self, seat):
        return seat in lobby and secrets.compare_digest(
            self.headers.get("X-Player", "").encode(), lobby[seat]["token"].encode()
        )

    def do_GET(self):
        global request_count
        request_count += 1
        url = urlsplit(self.path)
        if url.path == ROOM + "health":
            return self.reply({
                "ok": True, "room": ROOM.strip("/"), "players": 12,
                "uptime": round(time.monotonic() - started), "requests": request_count,
            })
        if url.path in (ROOM, ROOM + "tv"):
            page = "phone.html" if url.path == ROOM else "index.html"
            return self.reply((ROOT / page).read_bytes(), mime="text/html; charset=utf-8")
        if url.path.startswith(ROOM + "src/"):
            try:
                target = (ROOT / unquote(url.path[len(ROOM):])).resolve()
                target.relative_to(ROOT / "src")
                if target.is_file() and target.suffix in ASSETS:
                    return self.reply(target.read_bytes(), mime=ASSETS[target.suffix])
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
            with changed:
                changed.wait_for(lambda: acts, wait)
                result, acts[:] = acts[:], []
            return self.reply(result, 200 if result else 204)
        if url.path == ROOM + "seats":
            with changed:
                active = active_players()
                seats = [{"seat": n, "name": p["name"], "claim": p["claim"],
                          "online": str(n) in active} for n, p in sorted(lobby.items())]
            return self.reply(seats)
        if url.path == ROOM + "lobby":
            with changed:
                active = active_players()
            return self.reply({
                "room": ROOM.strip("/"), "players": active,
                "ready": sum(player["ready"] for player in active.values()),
                # Seats kept for a phone that dropped off are not free, though nobody is there.
                "held": sorted(lobby),
            })
        if url.path == ROOM + "save":
            return self.reply(room_save)
        if url.path == ROOM + "state":
            try:
                seat = int(query.get("seat", ["0"])[0])
            except ValueError:
                return self.reply(status=400)
            with changed:
                fresh = changed.wait_for(
                    lambda: (seat, self.headers.get("X-Player")) in released or
                    (bool(state) and query.get("last") != [str(state["id"])]), wait
                )
                if (seat, self.headers.get("X-Player")) in released:
                    return self.reply(status=403)
                view = None
                if fresh:
                    owner = self.owns(seat)
                    view = {k: state[k] for k in ("title", "seat", "id")}
                    view["headline"] = str(state.get("headline", ""))[:200]
                    # Lets a phone that reconnects place a running clock correctly.
                    view["age"] = round((time.monotonic() - state_time) * 1000)
                    view["controls"] = state["controls"] if owner and state["seat"] in (0, seat) else []
                    clue_seat = state.get("secretSeat", 1)
                    can_see_clues = owner and seat == clue_seat
                    view["secret"] = state.get("secret", []) if can_see_clues else []
                    view["danger"] = state.get("danger", []) if can_see_clues else []
                    if can_see_clues and state.get("rivals"):
                        view["rivals"] = state.get("rivals", [])
                    if owner and state["seat"] in (0, seat) and state.get("clueInput"):
                        view["clueInput"] = state.get("clueInput")
                    view["dashboard"] = state.get("dashboards", {}).get(str(seat)) if owner else None
            return self.reply(view, 200 if view else 204)
        self.reply(status=404)

    def do_POST(self):
        origin = self.headers.get("Origin")
        if origin and origin != "http://" + self.headers.get("Host", ""):
            return self.reply(status=403)
        if self.path in (ROOM + "state", ROOM + "save", ROOM + "release") and not self.host():
            return self.reply(status=403)
        try:
            length = int(self.headers["Content-Length"])
            if not 0 < length <= 524288:
                raise ValueError
            data = json.loads(self.rfile.read(length))
            if not isinstance(data, dict):
                raise ValueError
            with changed:
                status = self.update(data)
        except (ValueError, TypeError, KeyError, RecursionError):
            status = 400
        self.reply(status=status)

    def update(self, data):
        global state, state_time, move, room_save, moves_taken
        if self.path == ROOM + "state":
            if not valid_state(data) or not isinstance(data.get("dashboards", {}), dict):
                return 400
            if state and data["id"] <= state["id"]:
                return 204 if state == data else 409
            # A redraw that leaves the buttons as they were must not swallow a tap still on its way.
            if move and (move["id"] < data.get("since", data["id"]) or data.get("ack") == move["n"]):
                move = None
            state, state_time = data, time.monotonic()
            if state.get("completed") is True:
                store_save(None)
            changed.notify_all()
        elif self.path == ROOM + "release":
            seat = data.get("seat")
            if type(seat) is not int or seat not in lobby or data.get("claim") != lobby[seat]["claim"]:
                return 409
            released.add((seat, lobby.pop(seat)["token"]))
            if move and move["seat"] == seat:
                move = None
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
                return 400
            # A heartbeat from the old phone must not reclaim a released seat.
            if (seat, token) in released:
                return 403
            if seat in lobby and not self.owns(seat):
                return 409
            for previous in list(lobby):
                if previous != seat and self.owns(previous):
                    del lobby[previous]
            if seat:
                lobby[seat] = {
                    "claim": lobby[seat]["claim"] if seat in lobby else secrets.token_hex(8),
                    "name": name.strip(), "token": token, "badge": badge,
                    "ready": data.get("ready") is True, "seen": time.monotonic(),
                }
        elif self.path == ROOM + "save":
            if not isinstance(data.get("payload"), dict):
                return 400
            store_save({"saved": time.time(), "payload": data["payload"]})
        elif self.path == ROOM + "moves":
            seat = data.get("seat")
            index = data.get("i")
            if type(seat) is not int or not self.owns(seat):
                return 403
            if (move or not state or type(data.get("id")) is not int
                    or not state.get("since", state["id"]) <= data["id"] <= state["id"]
                    or type(index) is not int or state["seat"] not in (0, seat)
                    or not any(c["i"] == index and not c["off"] for c in state["controls"])):
                return 409
            text = data.get("text")
            if text is not None and (not isinstance(text, str) or len(text) > 40):
                return 400
            moves_taken += 1
            move = {"i": index, "seat": seat, "id": data["id"], "n": moves_taken}
            if text is not None:
                move["text"] = text
            changed.notify_all()
        elif self.path == ROOM + "acts":
            seat, kind, value = data.get("seat"), data.get("kind"), data.get("value")
            if type(seat) is not int or not self.owns(seat):
                return 403
            # A value is one whole number, or a short list of them for a trade.
            parts = value if isinstance(value, list) else [] if value is None else [value]
            if len(parts) > 64 or not all(type(n) is int and 0 <= n < 10**8 for n in parts):
                return 400
            if kind not in state.get("open", {}).get(str(seat), []):
                return 409
            if sum(act["seat"] == seat for act in acts) >= 3:
                return 429
            acts.append({"seat": seat, "kind": kind, "value": value})
            changed.notify_all()
        else:
            return 404
        return 204


def main():
    global save_path, room_save
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--open", action="store_true", help="open the host display automatically")
    args = parser.parse_args()
    try:
        server = RoomServer(("", 8765), Relay)
    except OSError as error:
        parser.exit(1, f"Cannot open port 8765. Check for another GamesBoard window.\n{error}\n")
    with server:
        save_path = Path.home() / ".gamesboard" / "match.json"
        room_save = load_save(save_path)
        try:
            addresses = socket.gethostbyname_ex(socket.gethostname())[2]
        except OSError:
            addresses = []
        ips = [ip for ip in addresses if ipaddress.ip_address(ip).is_private
               and not ipaddress.ip_address(ip).is_loopback]
        if not ips:
            print("No LAN found. Connect to home Wi-Fi and restart to use phones.")
            ips = ["127.0.0.1"]
        print("GamesBoard  |  Keep the TV link private. Press Ctrl+C to close the room.")
        for i, address in enumerate(sorted(set(ips), key=lambda ip: not ip.startswith("192.168."))):
            base = f"http://{address}:8765{ROOM}"
            tv = f"{base}tv#{HOST_KEY}"
            print(f"TV or laptop: {tv}\nPhones:       {base}", flush=True)
            if not i and args.open:
                webbrowser.open(tv)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("Room closed.")


if __name__ == "__main__":
    main()
