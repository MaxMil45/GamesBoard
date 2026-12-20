import json
import threading
import unittest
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

    def test_snapshot_save(self):
        status = self.post("save", {"payload": {"version": 1, "game": 0}})
        self.assertEqual(status, 204)
        status, payload = self.get("save")
        self.assertEqual(status, 200)
        self.assertEqual(payload["payload"]["game"], 0)


if __name__ == "__main__":
    unittest.main()
