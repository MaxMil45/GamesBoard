import http.client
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
        server.moved.clear()
        server.blocks.clear()
        server.state = {}
        server.move = None
        server.acts.clear()
        server.acts_seq.clear()
        server.cheered.clear()
        server.seen_acts.clear()
        server.seen_cheers.clear()
        server.save_failed = False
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
        self.assertGreaterEqual(seat["away"], 30)
        self.rejected(403, self.post, "release", seat, self.player)
        self.post("release", seat, self.host)
        self.rejected(403, self.post, "lobby", self.join, self.player)
        self.rejected(403, self.get, "state?seat=1", self.player)
        self.post("lobby", self.join, self.other)
        self.rejected(409, self.post, "release", seat, self.host)
        self.assertEqual(self.get("lobby")[1]["ready"], 1)

    def test_released_seat_cannot_submit_move_or_act_against_replacement(self):
        self.post("lobby", self.join, self.player)
        view = dict(
            id=1, title="Secret Match", seat=1, seats=2, covered=[],
            dashboards={"1": "replacement-secret"},
            controls=[dict(i=0, label="Go", off=False)],
            open={"1": ["play"]},
        )
        self.post("state", view, self.host)
        server.lobby[1]["seen"] -= 31
        seat = self.get("seats", self.host)[1][0]
        self.post("release", seat, self.host)
        self.post("lobby", self.join, self.other)
        self.rejected(403, self.post, "moves", dict(id=1, i=0, seat=1), self.player)
        self.rejected(403, self.post, "acts", dict(seat=1, kind="play", value=1), self.player)
        self.assertEqual(self.get("state?seat=1", self.other)[1]["dashboard"], "replacement-secret")
        self.assertEqual(self.post("moves", dict(id=1, i=0, seat=1), self.other), 204)

    def test_handover_stress_ten_repeats_blocks_stale_moves_and_private_state(self):
        for round_no in range(1, 11):
            server.lobby.clear()
            server.released.clear()
            server.moved.clear()
            server.blocks.clear()
            server.state = {}
            server.move = None
            old_phone = {"X-Player": f"{round_no:02d}" + "a" * 30}
            new_phone = {"X-Player": f"{round_no:02d}" + "b" * 30}
            self.post("lobby", self.join, old_phone)
            view = dict(
                id=round_no, title="Handover Stress", seat=1, seats=2, covered=[],
                dashboards={"1": f"secret-{round_no}"},
                controls=[dict(i=0, label="Move", off=False)],
                open={"1": ["play"]},
            )
            self.post("state", view, self.host)
            server.lobby[1]["seen"] -= 31
            seat = self.get("seats", self.host)[1][0]
            self.post("release", seat, self.host)
            # Re-post state simulating a host refresh during handover.
            self.post("state", dict(view, id=round_no + 100), self.host)
            self.post("lobby", self.join, new_phone)
            self.rejected(403, self.post, "moves", dict(id=round_no + 100, i=0, seat=1), old_phone)
            self.rejected(403, self.get, "state?seat=1", old_phone)
            self.assertEqual(
                self.get("state?seat=1", new_phone)[1]["dashboard"],
                f"secret-{round_no}",
            )
            self.assertEqual(
                self.post("moves", dict(id=round_no + 100, i=0, seat=1), new_phone),
                204,
            )

    def test_covered_seat_is_blocked_and_handed_back(self):
        self.post("lobby", self.join, self.player)
        self.post("lobby", dict(self.join, seat=2), self.other)
        view = dict(
            id=1, title="You Know", seat=0, seats=2, covered=[1],
            dashboards={"1": "secret-hand", "2": "other-hand"},
            controls=[dict(i=0, label="Play", off=False)],
            open={"1": [], "2": ["play"]},
        )
        self.rejected(400, self.post, "state", dict(view, covered=[True]), self.host)
        self.rejected(400, self.post, "state", dict(view, covered=[13]), self.host)
        self.post("state", view, self.host)

        covered_view = self.get("state?seat=1", self.player)[1]
        self.assertEqual(covered_view["covered"], [1])
        self.assertEqual(covered_view["controls"], [])
        self.assertIsNone(covered_view["dashboard"])
        self.rejected(409, self.post, "moves", dict(id=1, i=0, seat=1), self.player)
        self.rejected(409, self.post, "acts", dict(seat=1, kind="play", value=1), self.player)
        # Table talk cheers still work while covered.
        self.assertEqual(self.post("acts", dict(seat=1, kind="cheer", value=1), self.player), 204)

        other_view = self.get("state?seat=2", self.other)[1]
        self.assertEqual(other_view["dashboard"], "other-hand")
        self.assertEqual(len(other_view["controls"]), 1)

        # Uncovering restores controls and dashboard at once.
        self.post("state", dict(view, id=2, covered=[], open={"1": ["play"], "2": ["play"]}), self.host)
        restored = self.get("state?seat=1", self.player)[1]
        self.assertEqual(restored["covered"], [])
        self.assertEqual(restored["dashboard"], "secret-hand")
        self.assertEqual(len(restored["controls"]), 1)

    def test_table_talk(self):
        self.post("lobby", self.join, self.player)
        cheer = {"seat": 1, "kind": "cheer", "value": 2}
        self.rejected(403, self.post, "acts", cheer, self.other)
        for bad in (6, -1, "1", None, [1]):
            self.rejected(400, self.post, "acts", dict(cheer, value=bad), self.player)
        # Open to everyone at any time, but only so often.
        self.post("acts", cheer, self.player)
        self.assertEqual(self.get("acts", self.host)[1], [cheer])
        self.rejected(429, self.post, "acts", cheer, self.player)
        server.cheered.clear()
        self.post("acts", cheer, self.player)
        server.cheered.clear()
        self.rejected(429, self.post, "acts", cheer, self.player)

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

    def test_recordings_can_be_asked_for_in_pieces(self):
        url = self.base + "src/voice/day-1.mp3"
        whole = urllib.request.urlopen(url)
        body = whole.read()
        self.assertEqual((whole.status, whole.headers["Content-Type"]), (200, "audio/mpeg"))
        for asked, first, last in (("bytes=0-1", 0, 1), ("bytes=100-", 100, len(body) - 1)):
            with urllib.request.urlopen(urllib.request.Request(url, headers={"Range": asked})) as piece:
                self.assertEqual(piece.status, 206)
                self.assertEqual(piece.headers["Content-Range"], f"bytes {first}-{last}/{len(body)}")
                self.assertEqual(piece.read(), body[first:last + 1])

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
        for bad in ([1, -1], [1, "2"], [[1]], [True], [1] * 97):
            self.rejected(400, self.post, "acts", dict(second, value=bad), self.player)
        self.assertEqual(self.get("acts", self.host)[1], [first, second])
        self.assertEqual(self.get("acts", self.host)[0], 204)
        self.post("acts", dict(second, value=[1] * 96), self.player)
        self.assertEqual(len(self.get("acts", self.host)[1][0]["value"]), 96)
        for _ in range(3):
            self.post("acts", dict(second, value=[1, 0, 50, 3]), self.player)
        self.rejected(429, self.post, "acts", second, self.player)
        self.assertGreaterEqual(self.get("state?seat=1", self.player)[1]["age"], 0)

    def test_turn_privacy_and_duplicate_moves(self):
        self.post("lobby", self.join, self.player)
        self.post("lobby", dict(self.join, seat=2), self.other)
        view = dict(id=1, title="Game", seat=2,
                    dashboards={"1": "cash", "2": "key"}, controls=[
                        dict(i=0, label="Bid", off=False), dict(i=1, label="Pass", off=True)])
        self.post("state", view, self.host)
        for headers in (self.player, None):
            public = self.get("state?seat=2", headers)[1]
            self.assertIsNone(public["dashboard"])
            self.assertEqual(public["controls"], [])
        self.assertEqual(self.get("state?seat=1", self.player)[1]["dashboard"], "cash")
        private = self.get("state?seat=2", self.other)[1]
        self.assertEqual(private["dashboard"], "key")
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

    def test_spectator_control_isolation(self):
        spectator = {"X-Player": "c" * 32}
        self.post("lobby", self.join, self.player)
        self.post("lobby", dict(self.join, seat=2), self.other)
        self.post("lobby", dict(self.join, seat=3, name="Watcher"), spectator)
        view = dict(
            id=1, title="Oligopoly", seat=0, seats=2,
            dashboards={"1": "p1", "3": "leak"},
            controls=[dict(i=0, label="Roll", off=False)],
        )
        self.post("state", view, self.host)
        p1 = self.get("state?seat=1", self.player)[1]
        self.assertEqual(len(p1["controls"]), 1)
        self.assertEqual(p1["seats"], 2)
        p3 = self.get("state?seat=3", spectator)[1]
        self.assertEqual(p3["controls"], [])
        self.assertIsNone(p3["dashboard"])
        self.assertEqual(p3["seats"], 2)
        self.rejected(403, self.post, "moves", dict(id=1, i=0, seat=3), spectator)
        self.assertEqual(self.post("moves", dict(id=1, i=0, seat=2), self.other), 204)

    def test_tonights_score_reaches_everyone(self):
        self.post("lobby", self.join, self.player)
        view = dict(id=1, title="GamesBoard", seat=0, controls=[], night=[["Ana", 2], ["Ben", 0]])
        self.post("state", view, self.host)
        self.assertEqual(self.get("state?seat=1", self.player)[1]["night"], [["Ana", 2], ["Ben", 0]])
        self.assertEqual(self.get("state?seat=0")[1]["night"], [["Ana", 2], ["Ben", 0]])
        for bad in ("Ana", [["Ana"]], [["Ana", "2"]], [["Ana", -1]], [["x" * 41, 1]], [["Ana", 1]] * 13):
            self.rejected(400, self.post, "state", dict(view, id=2, night=bad), self.host)

    def test_news_of_the_last_move_reaches_everyone(self):
        self.post("lobby", self.join, self.player)
        beat = dict(who="Ana", color="#fff", icon="", next="Ben, your turn!", nextColor="", lines=["Ana drew a card."], total=4200, left=4000)
        view = dict(id=1, title="GamesBoard", seat=0, controls=[], beat=beat)
        self.post("state", view, self.host)
        self.assertEqual(self.get("state?seat=1", self.player)[1]["beat"], beat)
        self.assertEqual(self.get("state?seat=0")[1]["beat"], beat)
        for bad in ("Ana", dict(beat, lines="Ana"), dict(beat, lines=["a"] * 4), dict(beat, lines=[1]), dict(beat, left=-1), dict(beat, total=True), dict(beat, who=1)):
            self.rejected(400, self.post, "state", dict(view, id=2, beat=bad), self.host)
        del view["beat"]
        self.post("state", dict(view, id=2), self.host)
        self.assertNotIn("beat", self.get("state?seat=0")[1])

    def test_blocked_seats_reported_in_lobby(self):
        self.post("lobby", self.join, self.player)
        seat = self.get("seats", self.host)[1][0]
        self.post("release", seat, self.host)
        by_query = self.get("lobby?token=" + self.player["X-Player"])[1]
        self.assertEqual(by_query["blocked"], [1])
        by_header = self.get("lobby", {"X-GamesBoard-Token": self.player["X-Player"]})[1]
        self.assertEqual(by_header["blocked"], [1])
        by_other = self.get("lobby?token=" + self.other["X-Player"])[1]
        self.assertEqual(by_other["blocked"], [])
        no_token = self.get("lobby")[1]
        self.assertNotIn("blocked", no_token)

    def test_phones_choosing_a_seat_hear_the_teams(self):
        state = dict(id=1, title="Codewords", seat=0, seats=0, controls=[], sides=["Team 1", "Team 2"])
        for bad in ("Team 1", [1], ["x" * 21], ["Team"] * 13):
            self.rejected(400, self.post, "state", dict(state, sides=bad), self.host)
        self.post("state", state, self.host)
        self.assertEqual(self.get("state?seat=0", self.player)[1]["sides"], ["Team 1", "Team 2"])

    def test_released_phones_may_be_allowed_back(self):
        def release(seat):
            self.post("release", next(s for s in self.get("seats", self.host)[1] if s["seat"] == seat), self.host)
        self.post("lobby", dict(self.join, seat=1, name="Ana"), self.player)
        self.post("lobby", dict(self.join, seat=2, name="Ben"), self.other)
        release(1)
        release(2)
        self.rejected(403, self.get, "blocked", self.player)
        self.rejected(403, self.post, "allow", {}, self.player)
        blocked = self.get("blocked", self.host)[1]
        self.assertEqual([b["name"] for b in blocked], ["Ana", "Ben"])
        self.assertEqual(set(blocked[0]), {"id", "name"})  # Never the phone's own key.
        # A released phone does not come back by itself.
        self.rejected(403, self.post, "lobby", dict(self.join, seat=1, name="Ana"), self.player)
        # The host allows Ana back, and only her.
        self.post("allow", {"id": blocked[0]["id"]}, self.host)
        self.assertEqual(self.get("lobby?token=" + "a" * 32)[1]["blocked"], [])
        self.post("lobby", dict(self.join, seat=1, name="Ana"), self.player)
        self.rejected(403, self.post, "lobby", dict(self.join, seat=2, name="Ben"), self.other)
        # Released from two seats: allowed back to both.
        release(1)
        self.post("lobby", dict(self.join, seat=3, name="Ana"), self.player)
        self.assertEqual([b["name"] for b in self.get("blocked", self.host)[1]], ["Ben"])
        release(3)
        self.assertEqual([b["name"] for b in self.get("blocked", self.host)[1]], ["Ben", "Ana"])
        # A new match allows everyone.
        self.post("allow", {}, self.host)
        self.assertEqual(self.get("blocked", self.host)[1], [])
        self.post("lobby", dict(self.join, seat=1, name="Ana"), self.player)
        self.post("lobby", dict(self.join, seat=2, name="Ben"), self.other)

    def test_host_orders_phones_atomically(self):
        self.post("lobby", dict(self.join, seat=1, name="Amy"), self.player)
        self.post("lobby", dict(self.join, seat=2, name="Ben"), self.other)
        seats = lambda: self.get("seats", self.host)[1]
        claims = [s["claim"] for s in seats()]
        order = dict(order=[2, 0, 1], claims=claims)
        self.rejected(403, self.post, "seats", order, self.player)
        self.rejected(409, self.post, "seats", dict(order, order=[1, 1]), self.host)
        self.post("seats", order, self.host)
        self.assertEqual([(s["seat"], s["name"]) for s in seats()], [(1, "Ben"), (3, "Amy")])
        self.rejected(409, self.get, "state?seat=1", self.player)
        self.rejected(409, self.get, "state?seat=2", self.other)
        self.rejected(409, self.post, "seats", order, self.host)

    def test_closing_the_gaps_moves_phones_down(self):
        third = {"X-Player": "c" * 32}
        self.post("lobby", dict(self.join, seat=2, name="Ben"), self.player)
        self.post("lobby", dict(self.join, seat=5, name="Cy"), self.other)
        self.rejected(403, self.post, "seats", {}, self.player)
        self.post("state", dict(id=1, title="Game", seat=0, seats=0, controls=[]), self.host)
        self.post("seats", {}, self.host)
        held = lambda: [(s["seat"], s["name"]) for s in self.get("seats", self.host)[1]]
        self.assertEqual(held(), [(1, "Ben"), (2, "Cy")])
        # A phone asking for its old seat is sent to the new one, even while it waits for the TV.
        self.rejected(409, self.get, "state?seat=2", self.player)
        self.assertEqual(self.get("lobby?token=" + "a" * 32)[1]["seat"], 1)
        self.post("lobby", dict(self.join, seat=5, name="Cy"), self.other)
        self.assertEqual(held(), [(1, "Ben"), (2, "Cy")])
        # Once it has followed, its old seat is a free seat like any other.
        self.post("lobby", dict(self.join, seat=2, name="Cy"), self.other)
        self.post("lobby", dict(self.join, seat=5, name="Cy"), self.other)
        self.assertEqual(held(), [(1, "Ben"), (5, "Cy")])
        # Released after a move it never heard about: the seat it still remembers is closed to it as well.
        self.post("lobby", dict(self.join, seat=3, name="Dee"), third)
        self.post("seats", {}, self.host)
        self.post("release", self.get("seats", self.host)[1][2], self.host)
        self.rejected(403, self.post, "lobby", dict(self.join, seat=5, name="Cy"), self.other)

    def test_winners_and_no_cheer_forwarding(self):
        self.post("lobby", self.join, self.player)
        view = dict(
            id=1, title="Codewords", seat=1, seats=2,
            controls=[], noCheer=[1], winners=[],
        )
        self.post("state", view, self.host)
        got = self.get("state?seat=1", self.player)[1]
        self.assertEqual(got["noCheer"], [1])
        self.assertEqual(got["winners"], [])
        self.post("state", dict(view, id=2, seats=0, completed=True, headline="Ana wins!", winners=[1], noCheer=[]), self.host)
        end_view = self.get("state?seat=1", self.player)[1]
        self.assertEqual(end_view["winners"], [1])
        self.assertEqual(end_view["noCheer"], [])
        self.rejected(400, self.post, "state", dict(view, id=3, winners=[True]), self.host)
        self.rejected(400, self.post, "state", dict(view, id=4, noCheer=[99]), self.host)

    def test_replacement_does_not_inherit_a_bid_or_cheer(self):
        self.post("lobby", self.join, self.player)
        self.post("lobby", dict(self.join, seat=2), self.other)
        view = dict(id=1, title="Auction", seat=0, controls=[], open={"1": ["bid"], "2": ["bid"]})
        self.post("state", view, self.host)
        first = dict(seat=1, kind="bid", value=10)
        second = dict(seat=2, kind="bid", value=20)
        self.post("acts", first, self.player)
        self.post("acts", second, self.other)
        self.post("acts", dict(seat=1, kind="cheer", value=1), self.player)
        # An ordinary reconnection keeps the same seat claim and its outstanding actions.
        self.post("lobby", self.join, self.player)
        self.assertEqual(len(self.get("acts?ack=0", self.host)[1]), 3)
        self.post("release", self.get("seats", self.host)[1][0], self.host)
        self.post("lobby", self.join, {"X-Player": "c" * 32})
        self.assertEqual(self.get("acts?ack=0", self.host)[1], [second])
        self.assertEqual(len(server.acts_seq), 1)
        self.post("seats", {}, self.host)  # no gaps, no ownership changes
        self.assertEqual(self.get("acts?ack=0", self.host)[1], [second])
        self.post("lobby", dict(self.join, seat=0), self.other)
        self.assertEqual(self.get("acts?ack=0", self.host)[0], 204)
        self.assertEqual(server.acts_seq, {})

    def test_rematch_does_not_inherit_pending_or_in_flight_actions(self):
        self.post("lobby", self.join, self.player)
        view = dict(id=1, title="Game", seat=1, controls=[dict(i=0, label="Go", off=False)],
                    open={"1": ["bid"]})
        self.post("state", view, self.host)
        bid = dict(seat=1, kind="bid", value=10)
        self.post("acts", bid, self.player)
        self.post("moves", dict(id=1, seat=1, i=0), self.player)

        def finish_and_restart(*args, **kwargs):
            self.post("acts", dict(bid, value=11), self.player)
            self.post("state", dict(view, id=2, since=1, completed=True), self.host)
            self.rejected(409, self.post, "acts", bid, self.player)
            self.rejected(409, self.post, "moves", dict(id=2, seat=1, i=0), self.player)
            self.post("state", dict(view, id=3), self.host)
            self.post("acts", dict(bid, value=12), self.player)
            return False

        relay = server.Relay.__new__(server.Relay)
        relay.headers, relay.path = self.host, server.ROOM + "acts"
        relay.reply = finish_and_restart
        relay.do_GET()
        self.assertEqual(self.get("acts?ack=0", self.host)[1], [dict(bid, value=12)])
        self.assertEqual(self.get("moves", self.host)[0], 204)

    def test_failed_legacy_delivery_retries_only_unchanged_seats(self):
        self.post("lobby", self.join, self.player)
        self.post("lobby", dict(self.join, seat=2), self.other)
        self.post("acts", dict(seat=1, kind="cheer", value=0), self.player)
        retained = dict(seat=2, kind="cheer", value=2)
        self.post("acts", retained, self.other)

        def fail_during_replacement(*args, **kwargs):
            self.post("release", self.get("seats", self.host)[1][0], self.host)
            self.post("lobby", self.join, {"X-Player": "c" * 32})
            return False

        # Inject the failed write synchronously, without racing two real TV connections.
        relay = server.Relay.__new__(server.Relay)
        relay.headers, relay.path = self.host, server.ROOM + "acts"
        relay.reply = fail_during_replacement
        relay.do_GET()
        self.assertEqual(self.get("acts?ack=0", self.host)[1], [retained])
        self.assertEqual(len(server.acts_seq), 1)

    def test_closing_a_gap_drops_only_the_moved_players_actions(self):
        self.post("lobby", self.join, self.player)
        self.post("lobby", dict(self.join, seat=3), self.other)
        self.post("state", dict(id=1, title="Game", seat=0, controls=[dict(i=0, label="Go", off=False)]), self.host)
        self.post("moves", dict(id=1, i=0, seat=1), self.player)
        self.post("acts", dict(seat=3, kind="cheer", value=1), self.other)
        self.post("seats", {}, self.host)
        self.assertEqual(self.get("moves", self.host)[1]["seat"], 1)
        self.assertEqual(self.get("acts", self.host)[0], 204)

    def test_replaced_phone_loses_moves_and_private_state(self):
        self.post("lobby", self.join, self.player)
        view = dict(id=1, title="Game", seat=1, seats=2, dashboards={"1": "role"},
                    controls=[dict(i=0, label="Go", off=False)])
        self.post("state", view, self.host)
        self.post("moves", dict(id=1, i=0, seat=1), self.player)
        self.post("release", self.get("seats", self.host)[1][0], self.host)
        self.post("lobby", self.join, self.other)
        self.assertEqual(self.get("moves", self.host)[0], 204)
        self.post("state", dict(view, id=2, dashboards={"1": "fleet coordinates"}), self.host)
        public = self.get("state?seat=1")[1]
        self.assertNotIn("fleet coordinates", str(public))
        self.assertEqual(public["controls"], [])
        self.rejected(403, self.get, "state?seat=1", self.player)
        move = dict(id=2, i=0, seat=1)
        self.rejected(403, self.post, "moves", move, self.player)
        self.assertEqual(self.get("state?seat=1", self.other)[1]["dashboard"], "fleet coordinates")
        self.post("moves", move, self.other)
        self.assertEqual(self.get("moves", self.host)[1]["id"], 2)

    def test_seat_switch_clears_pending_move(self):
        self.post("lobby", self.join, self.player)
        view = dict(id=1, title="Game", seat=0, seats=2, controls=[dict(i=0, label="Go", off=False)])
        self.post("state", view, self.host)
        self.post("moves", dict(id=1, i=0, seat=1), self.player)
        # Switch from seat 1 to seat 2 before TV consumes move.
        self.post("lobby", dict(self.join, seat=2), self.player)
        self.assertEqual(self.get("moves", self.host)[0], 204)

    def test_malformed_json_and_bool_as_int_rejected(self):
        req = urllib.request.Request(
            self.base + "lobby",
            data=b"{bad json",
            headers={"Content-Type": "application/json", **self.player},
            method="POST",
        )
        self.rejected(400, urllib.request.urlopen, req)
        self.rejected(400, self.post, "lobby", dict(self.join, seat=True), self.player)
        self.rejected(400, self.post, "lobby", dict(self.join, badge=False), self.player)
        self.rejected(400, self.post, "state", dict(id=True, title="Bad", seat=0, controls=[]), self.host)
        self.rejected(400, self.post, "state", dict(id=1, title="Bad", seat=0, seats=True, controls=[]), self.host)
        self.post("lobby", self.join, self.player)
        self.post("state", dict(id=1, title="Game", seat=1, controls=[dict(i=0, label="Go", off=False)]), self.host)
        self.rejected(403, self.post, "moves", dict(id=1, i=0, seat=True), self.player)
        self.rejected(409, self.post, "moves", dict(id=1, i=False, seat=1), self.player)

    def test_repeated_acts_deduplicated_by_id(self):
        self.post("lobby", self.join, self.player)
        self.post("lobby", dict(self.join, seat=2), self.other)
        view = dict(id=1, title="Auction", seat=0, controls=[], open={"1": ["bid", "pass"], "2": ["bid"]})
        self.post("state", view, self.host)

        # Rejected act (409) must not burn its id.
        self.rejected(409, self.post, "acts", dict(seat=2, kind="pass", id="p-closed"), self.other)
        self.post("state", dict(view, id=2, open={"1": ["bid", "pass"], "2": ["bid", "pass"]}), self.host)
        self.assertEqual(self.post("acts", dict(seat=2, kind="pass", id="p-closed"), self.other), 204)
        self.assertEqual(len(self.get("acts", self.host)[1]), 1)

        # Same id repeated before and after drain counts once, and returns 204.
        first = dict(seat=1, kind="bid", value=20, id="bid-1")
        self.assertEqual(self.post("acts", first, self.player), 204)
        self.assertEqual(self.post("acts", first, self.player), 204)
        got = self.get("acts", self.host)[1]
        self.assertEqual(got, [first])
        self.assertEqual(self.post("acts", first, self.player), 204)
        self.assertEqual(self.get("acts", self.host)[0], 204)

        # Even after open closes, retrying an already-accepted id returns 204 and queues nothing.
        self.post("state", dict(view, id=3, open={"1": [], "2": ["bid"]}), self.host)
        self.assertEqual(self.post("acts", first, self.player), 204)
        self.assertEqual(self.get("acts", self.host)[0], 204)

        # Same id from another player's token is independent.
        self.post("state", dict(view, id=4, open={"1": ["bid"], "2": ["bid"]}), self.host)
        other_same_id = dict(seat=2, kind="bid", value=30, id="bid-1")
        self.assertEqual(self.post("acts", other_same_id, self.other), 204)
        self.assertEqual(self.get("acts", self.host)[1], [other_same_id])

        # New id from same player is a genuine second tap and still works.
        second = dict(seat=1, kind="bid", value=40, id="bid-2")
        self.assertEqual(self.post("acts", second, self.player), 204)
        self.assertEqual(self.get("acts", self.host)[1], [second])

        # Older phone omitting id still works and is not rejected.
        legacy = dict(seat=1, kind="bid", value=50)
        self.assertEqual(self.post("acts", legacy, self.player), 204)
        self.assertEqual(self.post("acts", legacy, self.player), 204)
        self.assertEqual(self.get("acts", self.host)[1], [legacy, legacy])

        # Malformed ids (including null, empty, save-breaking < >, too long, non-string) rejected with 400.
        for bad in (None, "", "a<b", "a b", "x" * 65, 123, True, ["a"]):
            self.rejected(400, self.post, "acts", dict(seat=1, kind="bid", value=60, id=bad), self.player)

        # Cheers deduplicate separately without polluting seen_acts.
        cheer = dict(seat=1, kind="cheer", value=1, id="cheer-1")
        self.assertEqual(self.post("acts", cheer, self.player), 204)
        self.assertEqual(self.post("acts", cheer, self.player), 204)
        self.assertEqual(self.get("acts", self.host)[1], [cheer])
        self.assertNotIn((self.player["X-Player"], "cheer-1"), server.seen_acts)

        # Bounded memory: exceeding SEEN_ACTS_MAX evicts oldest entries.
        for k in range(server.SEEN_ACTS_MAX + 5):
            server.remember(server.seen_acts, ("tok", f"id-{k}"), server.SEEN_ACTS_MAX)
        self.assertEqual(len(server.seen_acts), server.SEEN_ACTS_MAX)
        self.assertNotIn(("tok", "id-0"), server.seen_acts)
        self.assertIn(("tok", f"id-{server.SEEN_ACTS_MAX + 4}"), server.seen_acts)

    def test_acts_kept_until_acked_across_tv_reload(self):
        # A dying long-poll from a reloading TV must not swallow an accepted phone action.
        import http.client
        self.post("lobby", self.join, self.player)
        self.post("state", dict(id=1, title="Game", seat=0, controls=[], open={"1": ["bid"]}), self.host)
        action = dict(seat=1, kind="bid", value=25, id="bid-reload")
        self.assertEqual(self.post("acts", action, self.player), 204)
        # First TV poll reads the action with ack=0 (simulating pre-reload tab that dies before acking).
        conn = http.client.HTTPConnection("127.0.0.1", self.httpd.server_port, timeout=5)
        conn.request("GET", server.ROOM + "acts?ack=0", headers=self.host)
        first_res = conn.getresponse()
        first_body = json.loads(first_res.read())
        seq = int(first_res.getheader("X-Acts-Seq") or 0)
        conn.close()
        self.assertEqual(first_body, [action])
        self.assertGreater(seq, 0)
        # Reloaded TV polls again with ack=0 and still receives the unacked action.
        conn = http.client.HTTPConnection("127.0.0.1", self.httpd.server_port, timeout=5)
        conn.request("GET", server.ROOM + "acts?ack=0", headers=self.host)
        second_res = conn.getresponse()
        second_body = json.loads(second_res.read())
        conn.close()
        self.assertEqual(second_body, [action])
        # Once the TV acknowledges seq, the queue clears cleanly.
        self.assertEqual(self.get(f"acts?ack={seq}", self.host)[0], 204)
        # A stale ack from before a server restart (different boot token) never drops fresh actions.
        fresh = dict(seat=1, kind="bid", value=30, id="bid-after-restart")
        self.assertEqual(self.post("acts", fresh, self.player), 204)
        conn = http.client.HTTPConnection("127.0.0.1", self.httpd.server_port, timeout=5)
        conn.request("GET", server.ROOM + f"acts?ack={seq + 99}&boot=stale000", headers=self.host)
        stale_res = conn.getresponse()
        stale_body = json.loads(stale_res.read())
        fresh_boot = stale_res.getheader("X-Acts-Boot")
        fresh_seq = int(stale_res.getheader("X-Acts-Seq") or 0)
        conn.close()
        self.assertEqual(stale_body, [fresh])
        self.assertEqual(fresh_boot, server.acts_boot)
        self.assertEqual(self.get(f"acts?ack={fresh_seq}&boot={fresh_boot}", self.host)[0], 204)

    def test_local_addresses_filters_link_local(self):
        from unittest.mock import patch
        with patch("socket.gethostbyname_ex", return_value=("host", [], ["169.254.12.34", "127.0.0.1", "10.0.0.5", "192.168.1.42"])):
            with patch("socket.socket") as mock_sock:
                mock_sock.return_value.__enter__.return_value.getsockname.return_value = ("10.0.0.5", 12345)
                addrs = server.local_addresses()
        self.assertNotIn("169.254.12.34", addrs)
        self.assertNotIn("127.0.0.1", addrs)
        self.assertEqual(addrs[0], "10.0.0.5")
        self.assertIn("192.168.1.42", addrs)

    def test_failed_disk_save_warns_host_once_preserves_old_file_and_clears(self):
        import io
        from contextlib import redirect_stdout
        from pathlib import Path
        from tempfile import TemporaryDirectory
        from unittest.mock import patch

        def post_headers(path, payload, headers):
            req = urllib.request.Request(
                self.base + path,
                data=json.dumps(payload).encode(),
                headers={"Content-Type": "application/json", **(headers or {})},
                method="POST",
            )
            with urllib.request.urlopen(req) as res:
                return res.status, dict(res.headers)

        def get_headers(path, headers=None):
            req = urllib.request.Request(self.base + path, headers=headers or {})
            with urllib.request.urlopen(req) as res:
                return res.status, json.loads(res.read() or b"null"), dict(res.headers)

        self.post("lobby", self.join, self.player)
        with TemporaryDirectory() as folder, patch.object(server, "save_path", Path(folder) / "match.json"):
            # Initial good save succeeds and writes step 1.
            status, headers = post_headers("save", {"payload": {"step": 1, "game": 2}}, self.host)
            self.assertEqual(status, 204)
            self.assertEqual(headers.get("X-Save-Ok"), "1")
            self.assertEqual(server.load_save(server.save_path)["payload"], {"step": 1, "game": 2})

            # Two consecutive disk failures print once, report X-Save-Ok: 0 to host, keep old file, remove .tmp.
            out = io.StringIO()
            real_write = Path.write_text

            def fail_tmp(p, *args, **kwargs):
                if p.suffix == ".tmp":
                    real_write(p, "partial", encoding="utf-8")
                    raise OSError("disk full")
                return real_write(p, *args, **kwargs)

            with patch.object(Path, "write_text", fail_tmp), redirect_stdout(out):
                s1, h1 = post_headers("save", {"payload": {"step": 2, "game": 2}}, self.host)
                s2, h2 = post_headers("save", {"payload": {"step": 3, "game": 2}}, self.host)
            self.assertEqual((s1, s2), (204, 204))
            self.assertEqual((h1.get("X-Save-Ok"), h2.get("X-Save-Ok")), ("0", "0"))
            self.assertEqual(len(out.getvalue().strip().splitlines()), 1)
            self.assertEqual(server.load_save(server.save_path)["payload"], {"step": 1, "game": 2})
            self.assertFalse(server.save_path.with_suffix(".tmp").exists())

            # Host GET /save reports X-Save-Ok: 0, while phones never receive save status.
            _, _, save_h = get_headers("save", self.host)
            self.assertEqual(save_h.get("X-Save-Ok"), "0")
            self.post("state", dict(id=1, title="Oligopoly", seat=0, controls=[]), self.host)
            _, phone_body, phone_h = get_headers("state?seat=1", self.player)
            self.assertIsNone(phone_h.get("X-Save-Ok"))
            self.assertNotIn("saveFailed", phone_body)

            # Next successful save clears the warning and survives reload/restart.
            s3, h3 = post_headers("save", {"payload": {"step": 4, "game": 2}}, self.host)
            self.assertEqual((s3, h3.get("X-Save-Ok")), (204, "1"))
            self.assertFalse(server.save_failed)
            self.assertEqual(server.load_save(server.save_path)["payload"], {"step": 4, "game": 2})
            _, _, save_h2 = get_headers("save", self.host)
            self.assertEqual(save_h2.get("X-Save-Ok"), "1")

            # Failed unlink on completed match reports X-Save-Ok: 0, then succeeding clears it.
            out2 = io.StringIO()
            with patch.object(Path, "unlink", side_effect=OSError("locked")), redirect_stdout(out2):
                sc, hc = post_headers("state", dict(id=2, title="Over", seat=0, controls=[], completed=True), self.host)
            self.assertEqual((sc, hc.get("X-Save-Ok")), (204, "0"))
            self.assertTrue(server.save_path.exists())
            sc2, hc2 = post_headers("state", dict(id=3, title="Over", seat=0, controls=[], completed=True), self.host)
            self.assertEqual((sc2, hc2.get("X-Save-Ok")), (204, "1"))
            self.assertFalse(server.save_path.exists())

    def knock(self, path):
        """Asks for an address outside the room, as a phone that typed the short address does."""
        connection = http.client.HTTPConnection("127.0.0.1", self.httpd.server_port, timeout=10)
        try:
            connection.request("GET", path)
            answer = connection.getresponse()
            return answer.status, answer.getheader("Location"), answer.read().decode()
        finally:
            connection.close()

    def test_short_address_needs_the_code_from_the_tv(self):
        server.wrong_codes.clear()
        status, _, page = self.knock("/")
        self.assertEqual(status, 200)
        self.assertNotIn(server.CODE, page)
        self.assertNotIn(server.ROOM.strip("/"), page)
        wrong = "0000"  # Never a real code: they start at 1000.
        status, place, page = self.knock("/join?code=" + wrong)
        self.assertEqual((status, place), (403, None))
        self.assertNotIn(server.ROOM.strip("/"), page)
        status, place, _ = self.knock("/join?code=" + server.CODE)
        self.assertEqual((status, place), (303, self.base))
        # Guessing is slow: after a few wrong codes even the right one has to wait.
        for _ in range(server.CODE_TRIES):
            self.assertEqual(self.knock("/join?code=" + wrong)[0], 403)
        self.assertEqual(self.knock("/join?code=" + server.CODE)[:2], (429, None))
        server.wrong_codes.clear()

    def test_only_the_tv_sees_the_network_or_changes_it(self):
        for headers in ({}, self.player):
            self.rejected(403, self.get, "network", headers)
            self.rejected(403, self.post, "firewall", {}, headers)
            self.rejected(403, self.post, "close", {}, headers)
        network = self.get("network", self.host)[1]
        self.assertEqual((network["code"], network["port"]), (server.CODE, self.httpd.server_port))
        self.assertEqual(network["addresses"], [])  # This room listens to one computer only.

    def test_two_rooms_never_share_a_port(self):
        first = server.RoomServer(("127.0.0.1", 0), server.Relay)
        try:
            with self.assertRaises(OSError):
                server.RoomServer(("127.0.0.1", first.server_port), server.Relay)
        finally:
            first.server_close()

    def test_phone_routes_reject_oversized_bodies_and_bad_open_map(self):
        self.post("lobby", self.join, self.player)
        big = {"seat": 1, "name": "A" * 5000, "ready": True}
        self.rejected(400, self.post, "lobby", big, self.player)
        self.rejected(400, self.post, "moves", {"pad": "x" * 5000}, self.player)
        self.rejected(400, self.post, "acts", {"pad": "x" * 5000}, self.player)
        view = dict(id=1, title="Test", seat=0, controls=[])
        for bad_open in (
            {str(i): ["a"] for i in range(1, 14)},
            {"bad": ["a"]},
            {"1": ["a"] * 17},
            {"1": ["a" * 25]},
        ):
            self.rejected(400, self.post, "state", dict(view, open=bad_open), self.host)
        self.assertEqual(self.post("state", dict(view, open={"1": ["go"]}), self.host), 204)


if __name__ == "__main__":
    unittest.main()
