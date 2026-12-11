# -*- coding: utf-8 -*-
"""Мини-мок бэкенда библиотеки для прогона коллекции через newman.

Не часть домашнего задания: нужен только чтобы доказать, что запросы
и тесты коллекции рабочие. Запуск: python mock_server.py [port]
"""
import json
import re
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

USERS = {
    1: {"id": 1, "name": "Анна Смирнова", "email": "anna@example.com", "books": []},
    2: {"id": 2, "name": "Павел Орлов", "email": "pavel@example.com", "books": [2]},
}
BOOKS = {
    1: {"id": 1, "title": "1984", "author": "Джордж Оруэлл", "year": 1949, "available": True},
    2: {"id": 2, "title": "Гарри Поттер и философский камень", "author": "Дж. К. Роулинг", "year": 1997, "available": False},
    3: {"id": 3, "title": "Преступление и наказание", "author": "Ф. М. Достоевский", "year": 1866, "available": True},
}

USER_RE = re.compile(r"^/users/(\d+)$")
USER_BOOKS_RE = re.compile(r"^/users/(\d+)/books$")
USER_BOOK_RE = re.compile(r"^/users/(\d+)/books/(\d+)$")
BOOK_RE = re.compile(r"^/books/(\d+)$")


def public_user(uid):
    u = USERS[uid]
    return {**u, "books": list(u["books"])}


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    # ------------------------------------------------------------ helpers
    def _send(self, code, payload=None):
        body = b"" if payload is None else json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        if payload is not None:
            self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if body:
            self.wfile.write(body)

    def _read(self):
        n = int(self.headers.get("Content-Length") or 0)
        raw = self.rfile.read(n) if n else b""
        return json.loads(raw.decode("utf-8") or "{}")

    # ------------------------------------------------------------- routes
    def do_GET(self):
        path = urlparse(self.path).path.rstrip("/") or "/"

        if path == "/users":
            return self._send(200, [public_user(i) for i in sorted(USERS)])

        m = USER_RE.match(path)
        if m:
            uid = int(m.group(1))
            if uid not in USERS:
                return self._send(404, {"error": "user not found"})
            return self._send(200, public_user(uid))

        m = USER_BOOKS_RE.match(path)
        if m:
            uid = int(m.group(1))
            if uid not in USERS:
                return self._send(404, {"error": "user not found"})
            return self._send(200, [BOOKS[b] for b in USERS[uid]["books"] if b in BOOKS])

        if path == "/books":
            return self._send(200, [BOOKS[i] for i in sorted(BOOKS)])

        m = BOOK_RE.match(path)
        if m:
            bid = int(m.group(1))
            if bid not in BOOKS:
                return self._send(404, {"error": "book not found"})
            return self._send(200, BOOKS[bid])

        self._send(404, {"error": "not found"})

    def do_POST(self):
        path = urlparse(self.path).path.rstrip("/") or "/"

        if path == "/users":
            data = self._read()
            uid = max(USERS) + 1 if USERS else 1
            USERS[uid] = {
                "id": uid,
                "name": data.get("name", ""),
                "email": data.get("email", ""),
                "books": [],
            }
            return self._send(201, public_user(uid))

        if path == "/books":
            data = self._read()
            bid = max(BOOKS) + 1 if BOOKS else 1
            BOOKS[bid] = {
                "id": bid,
                "title": data.get("title", ""),
                "author": data.get("author", ""),
                "year": data.get("year"),
                "available": True,
            }
            return self._send(201, BOOKS[bid])

        m = USER_BOOK_RE.match(path)
        if m:
            uid, bid = int(m.group(1)), int(m.group(2))
            if uid not in USERS or bid not in BOOKS:
                return self._send(404, {"error": "user or book not found"})
            if bid in USERS[uid]["books"]:
                return self._send(409, {"error": "book already taken"})
            if not BOOKS[bid]["available"]:
                return self._send(409, {"error": "book is not available"})
            USERS[uid]["books"].append(bid)
            BOOKS[bid]["available"] = False
            return self._send(
                201,
                {
                    "message": f"Книга {bid} выдана пользователю {uid}",
                    "user_id": uid,
                    "book_id": bid,
                },
            )

        self._send(404, {"error": "not found"})

    def do_PUT(self):
        path = urlparse(self.path).path.rstrip("/") or "/"

        m = USER_RE.match(path)
        if m:
            uid = int(m.group(1))
            if uid not in USERS:
                return self._send(404, {"error": "user not found"})
            data = self._read()
            USERS[uid]["name"] = data.get("name", USERS[uid]["name"])
            USERS[uid]["email"] = data.get("email", USERS[uid]["email"])
            return self._send(200, public_user(uid))

        m = BOOK_RE.match(path)
        if m:
            bid = int(m.group(1))
            if bid not in BOOKS:
                return self._send(404, {"error": "book not found"})
            data = self._read()
            BOOKS[bid]["title"] = data.get("title", BOOKS[bid]["title"])
            BOOKS[bid]["author"] = data.get("author", BOOKS[bid]["author"])
            BOOKS[bid]["year"] = data.get("year", BOOKS[bid]["year"])
            return self._send(200, BOOKS[bid])

        self._send(404, {"error": "not found"})

    def do_DELETE(self):
        path = urlparse(self.path).path.rstrip("/") or "/"

        m = USER_BOOK_RE.match(path)
        if m:
            uid, bid = int(m.group(1)), int(m.group(2))
            if uid not in USERS or bid not in USERS[uid]["books"]:
                return self._send(404, {"error": "book is not taken by this user"})
            USERS[uid]["books"].remove(bid)
            if bid in BOOKS:
                BOOKS[bid]["available"] = True
            return self._send(204)

        m = USER_RE.match(path)
        if m:
            uid = int(m.group(1))
            if uid not in USERS:
                return self._send(404, {"error": "user not found"})
            del USERS[uid]
            return self._send(204)

        m = BOOK_RE.match(path)
        if m:
            bid = int(m.group(1))
            if bid not in BOOKS:
                return self._send(404, {"error": "book not found"})
            del BOOKS[bid]
            return self._send(204)

        self._send(404, {"error": "not found"})

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 3000
    srv = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    print(f"mock library API on http://localhost:{port}", flush=True)
    srv.serve_forever()
