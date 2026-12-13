#!/usr/bin/env python3
"""
Defines Tersten's custom dimensions and metrics in Google Analytics (GA Admin API).

The event parameters the app sends (src/analytics.ts) only show up as breakdowns in the standard
reports once they are registered on the GA property. The script can be run again: definitions that
already exist are skipped, only the missing ones are added.

Sign-in: gcloud's own client cannot ask for Analytics edit access ("This app is blocked"), so the
desktop OAuth client from Pengolo's scripts is reused (~/.android-keys/pengolo-cli-oauth.json), with
the same Google account. The first run opens a Google sign-in in the browser; the refresh token is
kept in ~/.android-keys/pengolo-ga-token.json and shared with Pengolo's copy of this script.

Run:  python3 scripts/analytics/ga_definitions.py [--dry-run]
"""
import http.server
import json
import os
import secrets
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

PROPERTY = "properties/569512609"  # tersten-32c25
KEYS = os.path.expanduser("~/.android-keys")
CLIENT_FILE = os.path.join(KEYS, "pengolo-cli-oauth.json")
TOKEN_FILE = os.path.join(KEYS, "pengolo-ga-token.json")
SCOPES = "https://www.googleapis.com/auth/analytics.edit https://www.googleapis.com/auth/cloud-platform"
API = "https://analyticsadmin.googleapis.com/v1beta"

# (parameter, display name, description): event-scoped text dimensions.
# Keep in step with DIMENSION_PARAMS in src/analytics.firebase.ts.
EVENT_DIMENSIONS = [
    ("mode", "Game mode", "duo (two players) / solo / intro (first-launch try-out)"),
    ("theme", "Word theme", "Theme id: karisik, noel, futbol, unluler, arabalar, hayvanlar, yemekler, diger"),
    ("rounds", "Match length", "Rounds in a two-player match (0 outside two-player games)"),
    ("round", "Round", "Round number within the match"),
    ("part", "Take part", "word (the secret word is said) / copy (the backwards sound is imitated)"),
    ("reason", "Take error", "mic_denied / too_short / start_failed / read_failed"),
    ("result", "Result", "round_end: correct / wrong / solo; match_end: win / draw; intro_end: done / skipped"),
    ("word", "Word source", "How the secret word was chosen: suggested / typed / none"),
    ("slow", "Slow used", "Slow playback was on during the round (1/0)"),
    ("step", "Step", "Screen step at a restart or a skipped try-out: say / p2 / guess / result"),
    ("mid_round", "Left mid round", "The game was left in the middle of a round (1/0)"),
    ("setting", "Setting", "language / sound / howto"),
    ("choice", "Setting choice", "New value of the setting"),
    ("action", "Reminder action", "New Year's Eve reminder: set / cancel / denied"),
    ("from", "Ad moment", "When the full-screen ad came: score / next / restart / exit"),
]

# (parameter, display name, description, unit): event-scoped metrics.
EVENT_METRICS = [
    ("seconds", "Duration", "Take length, round length or time in the game", "SECONDS"),
    ("suggests", "Word suggestions", "Taps on Suggest in the round", "STANDARD"),
    ("retakes", "Retakes", "Takes thrown away with Again in the round", "STANDARD"),
    ("listens", "Backwards listens", "Taps on the backwards sound in the round", "STANDARD"),
    ("margin", "Score margin", "Score difference at the end of a match", "STANDARD"),
    ("named", "Names typed", "Player names typed in the match (0-2)", "STANDARD"),
    ("rounds_done", "Rounds played", "Rounds finished before leaving the game", "STANDARD"),
    ("count", "Rounds finished all time", "Rounds finished across launches, when the rating prompt is asked", "STANDARD"),
]

# User properties (App.tsx, review.ts).
USER_DIMENSIONS = [
    ("app_lang", "App language", "Language chosen in the app: tr / en"),
    ("sound", "App sounds", "on / off"),
    ("rounds_pref", "Preferred match length", "Rounds picked on the home screen"),
    ("rounds_total", "Rounds played bucket", "0 / 1-2 / 3-9 / 10-29 / 30+"),
]


def post_form(url: str, fields: dict) -> dict:
    req = urllib.request.Request(url, data=urllib.parse.urlencode(fields).encode(),
                                 headers={"Content-Type": "application/x-www-form-urlencoded"})
    return json.load(urllib.request.urlopen(req))


def login(client: dict) -> str:
    """Yerel adrese dönen tarayıcı girişi; yenileme anahtarını saklar."""
    got: dict = {}
    state = secrets.token_urlsafe(16)

    class Handler(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            ok = q.get("state", [""])[0] == state and "code" in q
            if ok:
                got["code"] = q["code"][0]
            elif "error" in q:
                got["error"] = q["error"][0]
            self.send_response(200)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.end_headers()
            self.wfile.write(("Tersten: signed in, you can close this tab." if ok
                              else "Tersten: sign-in failed").encode())

        def log_message(self, *args):
            pass

    server = http.server.HTTPServer(("127.0.0.1", 0), Handler)
    redirect = f"http://127.0.0.1:{server.server_port}"
    url = client["auth_uri"] + "?" + urllib.parse.urlencode({
        "client_id": client["client_id"], "redirect_uri": redirect, "response_type": "code",
        "scope": SCOPES, "access_type": "offline", "prompt": "consent", "state": state,
    })
    print("Tarayıcıda Google girişi açılıyor. Açılmazsa bu adresi aç:\n" + url, flush=True)
    subprocess.run(["open", url])
    while "code" not in got and "error" not in got:
        server.handle_request()
    if "error" in got:
        sys.exit("Giriş başarısız: " + got["error"])
    tokens = post_form(client["token_uri"], {
        "code": got["code"], "client_id": client["client_id"], "client_secret": client["client_secret"],
        "redirect_uri": redirect, "grant_type": "authorization_code",
    })
    fd = os.open(TOKEN_FILE, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w") as f:
        json.dump({"refresh_token": tokens["refresh_token"]}, f)
    return tokens["access_token"]


def token() -> str:
    client = json.load(open(CLIENT_FILE))["installed"]
    if os.path.exists(TOKEN_FILE):
        try:
            return post_form(client["token_uri"], {
                "refresh_token": json.load(open(TOKEN_FILE))["refresh_token"],
                "client_id": client["client_id"], "client_secret": client["client_secret"],
                "grant_type": "refresh_token",
            })["access_token"]
        except urllib.error.HTTPError:
            pass  # süresi dolmuş ya da geri alınmış: yeniden giriş
    return login(client)


def ensure_api() -> None:
    """Analytics Admin API, OAuth istemcisinin projesinde açık olmalı (kota oraya yazılır)."""
    project = json.load(open(CLIENT_FILE))["installed"]["project_id"]
    name = f"projects/{project}/services/analyticsadmin.googleapis.com"
    base = "https://serviceusage.googleapis.com/v1"
    headers = {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"}
    state = json.load(urllib.request.urlopen(urllib.request.Request(f"{base}/{name}", headers=headers)))["state"]
    if state == "ENABLED":
        return
    print(f"Analytics Admin API {project} projesinde açılıyor...", flush=True)
    urllib.request.urlopen(urllib.request.Request(f"{base}/{name}:enable", data=b"{}", method="POST", headers=headers))
    time.sleep(20)  # açılması birkaç saniye sürer


def call(method: str, path: str, body=None):
    req = urllib.request.Request(
        f"{API}/{path}",
        method=method,
        data=json.dumps(body).encode() if body is not None else None,
        headers={
            "Authorization": f"Bearer {TOKEN}",
            "Content-Type": "application/json",
        },
    )
    try:
        with urllib.request.urlopen(req) as res:
            return json.load(res)
    except urllib.error.HTTPError as err:
        sys.exit(f"{method} {path} → {err.code}\n{err.read().decode()}")


def list_all(kind: str, key: str):
    items, page = [], ""
    while True:
        data = call("GET", f"{PROPERTY}/{kind}?pageSize=200" + (f"&pageToken={page}" if page else ""))
        items += data.get(key, [])
        page = data.get("nextPageToken", "")
        if not page:
            return items


def main() -> None:
    dry = "--dry-run" in sys.argv
    dims = {(d["parameterName"], d["scope"]) for d in list_all("customDimensions", "customDimensions")}
    mets = {m["parameterName"] for m in list_all("customMetrics", "customMetrics")}

    todo = []
    for param, name, desc in EVENT_DIMENSIONS:
        if (param, "EVENT") not in dims:
            todo.append(("customDimensions", {"parameterName": param, "displayName": name, "description": desc, "scope": "EVENT"}))
    for param, name, desc in USER_DIMENSIONS:
        if (param, "USER") not in dims:
            todo.append(("customDimensions", {"parameterName": param, "displayName": name, "description": desc, "scope": "USER"}))
    for param, name, desc, unit in EVENT_METRICS:
        if param not in mets:
            todo.append(("customMetrics", {"parameterName": param, "displayName": name, "description": desc, "scope": "EVENT", "measurementUnit": unit}))

    print(f"Var olan: {len(dims)} boyut, {len(mets)} metrik. Eklenecek: {len(todo)}")
    for kind, body in todo:
        print(f"  + {kind[6:-1].lower():9} {body['scope']:5} {body['parameterName']}")
        if not dry:
            call("POST", f"{PROPERTY}/{kind}", body)
    print("Bitti." if not dry else "Deneme: hiçbir şey yazılmadı.")


if __name__ == "__main__":
    TOKEN = token()
    ensure_api()
    main()
