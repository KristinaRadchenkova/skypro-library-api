# -*- coding: utf-8 -*-
"""Проверка коллекции по критериям задания."""
import json
import re
import sys
from pathlib import Path

path = Path(r"C:/Users/boykoff/Desktop/skypro-rest-api-library/Skypro Library API.postman_collection.json")
c = json.loads(path.read_text(encoding="utf-8"))

errors = []
requests = []


def walk(items, folder=""):
    for it in items:
        if "item" in it:
            walk(it["item"], it["name"])
        else:
            requests.append((folder, it))


walk(c["item"])

# 1. переменные
vars_ = {v["key"]: str(v.get("value", "")) for v in c.get("variable", [])}
print("schema:", c["info"]["schema"])
print("variables:", vars_)
for key in ("api_url", "user_id", "book_id"):
    if not vars_.get(key):
        errors.append(f"нет переменной {key} или значение пустое")

# 2. запросы, тесты, URL
verbs = {"GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"}
url_words = {"get", "create", "add", "update", "edit", "delete", "remove", "list", "take", "return", "give"}
methods = {}
print(f"\nвсего запросов: {len(requests)}\n")
for folder, it in requests:
    m = it["request"]["method"]
    methods[m] = methods.get(m, 0) + 1
    raw = it["request"]["url"]["raw"]
    segs = [s for s in raw.split("/") if s]

    if not raw.startswith("{{api_url}}/"):
        errors.append(f"{it['name']}: URL не начинается с {{{{api_url}}}}")

    for s in segs[1:]:
        if s.lower() in verbs | url_words:
            errors.append(f"{it['name']}: глагол в URL -> {s}")
        if re.fullmatch(r"\d+", s):
            errors.append(f"{it['name']}: захардкоженный id в URL -> {s}")

    if re.search(r"/users/[^/{]", raw) or re.search(r"/books/[^/{]", raw):
        pass  # отдельно проверим, что id-сегменты — переменные

    id_segments = [s for s in segs[2:] if not s.startswith("{{")]
    # сегмент сразу после /users или /books должен быть переменной
    for i, s in enumerate(segs):
        if s in ("users", "books") and i + 1 < len(segs):
            nxt = segs[i + 1]
            if not nxt.startswith("{{"):
                errors.append(f"{it['name']}: id не через переменную -> /{s}/{nxt}")

    tests = [e for e in it.get("event", []) if e.get("listen") == "test"]
    script = "\n".join(tests[0]["script"]["exec"]) if tests else ""
    n_tests = script.count("pm.test(")
    if not tests or n_tests < 1:
        errors.append(f"{it['name']}: нет тестов")
    if not re.search(r"pm\.response\.(to\.have\.status|code)", script):
        errors.append(f"{it['name']}: нет проверки статус-кода")

    body = "есть" if it["request"].get("body") else "-"
    print(f"[{folder}/{m}] {raw} | тестов: {n_tests} | тело: {body}")

# 3. набор операций: 2 сущности x (list, get, create, update, delete)
need = [
    ("GET", "{{api_url}}/users"),
    ("GET", "{{api_url}}/users/{{user_id}}"),
    ("POST", "{{api_url}}/users"),
    ("PUT", "{{api_url}}/users/{{user_id}}"),
    ("DELETE", "{{api_url}}/users/{{user_id}}"),
    ("GET", "{{api_url}}/books"),
    ("GET", "{{api_url}}/books/{{book_id}}"),
    ("POST", "{{api_url}}/books"),
    ("PUT", "{{api_url}}/books/{{book_id}}"),
    ("DELETE", "{{api_url}}/books/{{book_id}}"),
]
have = {(it["request"]["method"], it["request"]["url"]["raw"]) for _, it in requests}
for m, u in need:
    if (m, u) not in have:
        errors.append(f"нет обязательного запроса {m} {u}")

print("\nметоды:", methods)
print("тестов всего:", sum(
    "\n".join(e["script"]["exec"]).count("pm.test(")
    for _, it in requests for e in it.get("event", []) if e.get("listen") == "test"
))

if errors:
    print("\nОШИБКИ:")
    for e in errors:
        print(" -", e)
    sys.exit(1)
print("\nOK: все критерии структуры выполнены")
