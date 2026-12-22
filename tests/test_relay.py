import json
import threading
import unittest
import urllib.error
import urllib.request
from http.server import ThreadingHTTPServer

import server


class RelayTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.httpd = ThreadingHTTPServer(("127.0.0.1", 0), server.Relay)
        cls.thread = threading.Thread(target=cls.httpd.serve_forever, daemon=True)
        cls.thread.start()
        cls.base = f"http://127.0.0.1:{cls.httpd.server_port}{server.ROOM}"

    @classmethod
    def tearDownClass(cls):
        cls.httpd.shutdown()
        cls.httpd.server_close()

    def setUp(self):
        server.lobby.clear()
        server.released.clear()
        server.state = {}
        server.move = None
        server.acts.clear()
        self.host = {"X-Host": server.HOST_KEY}
        self.player = {"X-Player": "a" * 32}
        self.other = {"X-Player": "b" * 32}
        self.join = {"seat": 1, "name": "Test Player", "ready": True}

    def post(self, path, payload, headers=None):
        request = urllib.request.Request(
            self.base + path,
            data=json.dumps(payload).encode(),
            headers={"Content-Type": "application/json", **(headers or {})},
            method="POST",
        )
        with urllib.request.urlopen(request) as response:
            return response.status

    def get(self, path, headers=None):
        req = urllib.request.Request(self.base + path, headers=headers or {})
        with urllib.request.urlopen(req) as response:
            return response.status, json.loads(response.read() or b"null")

    def test_release_and_replacement(self):
        self.post("lobby", self.join, self.player)
        self.rejected(403, self.get, "seats", self.player)
        server.lobby[1]["seen"] -= 31
        seat = self.get("seats", self.host)[1][0]
        self.assertFalse(seat["online"])
        self.rejected(403, self.post, "release", seat, self.player)
        self.post("release", seat, self.host)
        self.rejected(403, self.post, "lobby", self.join, self.player)
        self.rejected(403, self.get, "state?seat=1", self.player)
        self.post("lobby", self.join, self.other)
        self.rejected(409, self.post, "release", seat, self.host)
        self.assertEqual(self.get("lobby")[1]["ready"], 1)

    def test_disk_recovery(self):
        from tempfile import TemporaryDirectory
        from unittest.mock import patch
        from pathlib import Path
        with TemporaryDirectory() as folder, patch.object(server, "save_path", Path(folder)/"match.json"):
            self.post("save", {"payload": {"game": 4}}, self.host)
            self.assertEqual(server.load_save(server.save_path)["payload"], {"game": 4})
            self.post("state", dict(id=1, title="Over", controls=[], seat=0, completed=True), self.host)
            self.assertFalse(server.save_path.exists())

    def test_health(self):
        status, payload = self.get("health")
        self.assertEqual(status, 200)
        self.assertTrue(payload["ok"])

    def test_game_engine_asset_is_served(self):
        request = urllib.request.urlopen(
            self.base + "src/games/scenic-route/engine.js"
        )
        self.assertEqual(request.status, 200)
        self.assertIn("GamesBoardRoad", request.read().decode())

    def test_static_asset_path_cannot_escape_source_tree(self):
        with self.assertRaises(urllib.error.HTTPError) as response:
            urllib.request.urlopen(self.base + "src/%2e%2e/%2e%2e/server.py")
        self.assertEqual(response.exception.code, 404)

    def test_lobby_ready(self):
        status = self.post("lobby", self.join, self.player)
        self.assertEqual(status, 204)
        status, payload = self.get("lobby")
        self.assertEqual(status, 200)
        self.assertEqual(payload["ready"], 1)
        self.assertNotIn("token", payload["players"]["1"])

    def test_snapshot_save(self):
        status = self.post("save", {"payload": {"version": 1, "game": 0}}, self.host)
        self.assertEqual(status, 204)
        status, payload = self.get("save", self.host)
        self.assertEqual(status, 200)
        self.assertEqual(payload["payload"]["game"], 0)
        self.post("state", dict(id=3, title="Game over", controls=[], seat=0,
                                completed=True), self.host)
        self.assertIsNone(self.get("save", self.host)[1])

    def rejected(self, code, fn, *args):
        with self.assertRaises(urllib.error.HTTPError) as response:
            fn(*args)
        self.assertEqual(response.exception.code, code)

    def test_host_only_routes(self):
        for route in ("save", "moves", "acts"):
            self.rejected(403, self.get, route, self.player)
        for route in ("save", "state"):
            self.rejected(403, self.post, route, {}, self.player)

    def test_ownership_and_reconnect(self):
        self.post("lobby", self.join, self.player)
        self.rejected(409, self.post, "lobby", self.join, self.other)
        server.lobby[1]["seen"] -= 31
        self.assertEqual(self.get("lobby")[1]["players"], {})
        self.rejected(409, self.post, "lobby", self.join, self.other)
        self.post("lobby", self.join, self.player)
        self.post("lobby", dict(self.join, seat=0), self.player)
        self.assertEqual(self.post("lobby", self.join, self.other), 204)

    def test_every_seat_can_act_at_once(self):
        self.post("lobby", self.join, self.player)
        self.post("lobby", dict(self.join, seat=2), self.other)
        view = dict(id=1, title="Auction", seat=0, controls=[], open={"1": ["bid"], "2": ["bid", "pass"]})
        self.rejected(400, self.post, "state", dict(view, open={"1": "bid"}), self.host)
        self.post("state", view, self.host)
        first, second = dict(seat=2, kind="bid", value=20), dict(seat=1, kind="bid", value=30)
        self.post("acts", first, self.other)
        self.post("acts", second, self.player)
        self.rejected(403, self.post, "acts", first, self.player)
        self.rejected(409, self.post, "acts", dict(seat=1, kind="pass"), self.player)
        self.rejected(400, self.post, "acts", dict(second, value=-5), self.player)
        self.rejected(400, self.post, "acts", dict(second, value="9"), self.player)
        for bad in ([1, -1], [1, "2"], [[1]], [True], [1] * 65):
            self.rejected(400, self.post, "acts", dict(second, value=bad), self.player)
        self.assertEqual(self.get("acts", self.host)[1], [first, second])
        self.assertEqual(self.get("acts", self.host)[0], 204)
        for _ in range(3):
            self.post("acts", dict(second, value=[1, 0, 50, 3]), self.player)
        self.rejected(429, self.post, "acts", second, self.player)
        self.assertGreaterEqual(self.get("state?seat=1", self.player)[1]["age"], 0)

    def test_turn_privacy_and_duplicate_moves(self):
        self.post("lobby", self.join, self.player)
        self.post("lobby", dict(self.join, seat=2), self.other)
        view = dict(id=1, title="Game", seat=2, secretSeat=2, secret=["Key"], danger=["Star"],
                    dashboards={"1": "cash"}, controls=[
                        dict(i=0, label="Bid", off=False), dict(i=1, label="Pass", off=True)])
        self.post("state", view, self.host)
        for headers in (self.player, None):
            public = self.get("state?seat=2", headers)[1]
            self.assertEqual(public["secret"], [])
            self.assertEqual(public["danger"], [])
            self.assertEqual(public["controls"], [])
        self.assertEqual(self.get("state?seat=1", self.player)[1]["dashboard"], "cash")
        private = self.get("state?seat=2", self.other)[1]
        self.assertEqual(private["secret"], ["Key"])
        self.assertEqual(private["danger"], ["Star"])
        self.assertIsNone(private["dashboard"])
        action = dict(id=1, i=0, seat=2)
        self.rejected(403, self.post, "moves", action, self.player)
        self.rejected(409, self.post, "moves", dict(action, seat=1), self.player)
        self.rejected(409, self.post, "moves", dict(action, i=1), self.other)
        self.post("moves", action, self.other)
        taken = self.get("moves", self.host)[1]
        self.assertEqual({k: taken[k] for k in action}, action)
        self.rejected(409, self.post, "moves", action, self.other)
        self.post("state", dict(view, id=2), self.host)
        self.assertEqual(self.get("moves", self.host)[0], 204)
        self.rejected(409, self.post, "moves", action, self.other)
        self.rejected(409, self.post, "state", view, self.host)

    def test_a_redraw_does_not_swallow_a_tap(self):
        self.post("lobby", self.join, self.player)
        view = dict(id=1, since=1, title="Game", seat=1, controls=[dict(i=0, label="Roll", off=False)])
        self.post("state", view, self.host)
        self.post("moves", dict(id=1, i=0, seat=1), self.player)
        # The TV redraws with the same buttons before it has picked the tap up.
        self.post("state", dict(view, id=2), self.host)
        taken = self.get("moves", self.host)[1]
        self.assertEqual(taken["id"], 1)
        # Once handled it is not delivered again, and a tap on the older view still counts.
        self.post("state", dict(view, id=3, ack=taken["n"]), self.host)
        self.assertEqual(self.get("moves", self.host)[0], 204)
        self.post("moves", dict(id=2, i=0, seat=1), self.player)
        # New buttons make old taps stale.
        self.post("state", dict(view, id=4, since=4), self.host)
        self.assertEqual(self.get("moves", self.host)[0], 204)
        self.rejected(409, self.post, "moves", dict(id=3, i=0, seat=1), self.player)


if __name__ == "__main__":
    unittest.main()
