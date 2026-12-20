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

    def post(self, path, payload):
        request = urllib.request.Request(
            self.base + path,
            data=json.dumps(payload).encode(),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(request) as response:
            return response.status

    def get(self, path):
        with urllib.request.urlopen(self.base + path) as response:
            return response.status, json.loads(response.read() or b"null")

    def test_health(self):
        status, payload = self.get("health")
        self.assertEqual(status, 200)
        self.assertTrue(payload["ok"])

    def test_game_engine_asset_is_served(self):
        request = urllib.request.urlopen(
            self.base + "src/games/scenic-route/engine.js"
        )
        self.assertEqual(request.status, 200)
        self.assertIn("GamesBoardLife", request.read().decode())

    def test_static_asset_path_cannot_escape_source_tree(self):
        with self.assertRaises(urllib.error.HTTPError) as response:
            urllib.request.urlopen(self.base + "src/%2e%2e/%2e%2e/server.py")
        self.assertEqual(response.exception.code, 404)

    def test_lobby_ready(self):
        status = self.post(
            "lobby",
            {
                "seat": 1,
                "name": "Test Player",
                "token": "0123456789abcdef0123456789abcdef",
                "ready": True,
            },
        )
        self.assertEqual(status, 204)
        status, payload = self.get("lobby")
        self.assertEqual(status, 200)
        self.assertEqual(payload["ready"], 1)
        self.assertNotIn("token", payload["players"]["1"])

    def test_snapshot_save(self):
        status = self.post("save", {"payload": {"version": 1, "game": 0}})
        self.assertEqual(status, 204)
        status, payload = self.get("save")
        self.assertEqual(status, 200)
        self.assertEqual(payload["payload"]["game"], 0)


if __name__ == "__main__":
    unittest.main()
