# Streaming API Playbook

A reusable reference for building the kind of backend `backend/app.py` is in this
project: a lightweight Python/Flask API that aggregates live sports, 24/7 TV
channels, and movie/series catalogs from third-party sources, rewrites their
stream manifests so any mobile/web video player can play them with zero custom
header configuration, and ships for free on Render/Railway/Koyeb/Vercel.

Everything here is written to be copy-pasted into a **new** project, not just
read about this one. Where a snippet is simplified, the real, battle-tested
version lives in `backend/app.py` at the referenced line.

---

## 1. The core idea

Most "free" live-TV/sports-stream sources (Stremio addons, IPTV aggregators,
token-gated CDNs) only work if the request carries the right `Referer`/`Origin`/
`User-Agent`, and the manifest often points at URLs that themselves need those
same headers. A browser `<video>` tag or a mobile player **cannot set those
headers** — so direct playback from the client always breaks with a 403 or a
blank player.

The fix is always the same three-step pattern, regardless of language or
hosting:

1. **Your server** fetches the upstream manifest/API *with the headers it
   demands* (you control this, the client doesn't need to).
2. **Rewrite every URL inside that manifest** to point back at your own API
   instead of the origin CDN.
3. **Relay the actual video chunks** through your server too (same reason),
   forwarding `Content-Type`/`Content-Length` so players don't choke.

Once you have this, *any* HLS (`.m3u8`) or DASH (`.mpd`) player — ExoPlayer,
AVPlayer, Shaka, `react-native-video`, `expo-video`, `video_player`/`chewie` —
just works with a plain URL. No custom headers, no native player patches.

---

## 2. Core stack (minimal, cheap to host)

| Package | Role |
| --- | --- |
| `flask>=3.0.0` | HTTP routing, JSON responses |
| `requests>=2.28.0` | All outbound calls to upstream sources |
| `gunicorn>=21.0.0` | Production WSGI server (never use Flask's dev server in prod) |
| `werkzeug.middleware.proxy_fix.ProxyFix` | Correct client IP/scheme behind Render/Railway/Vercel's reverse proxy |

That's genuinely the whole dependency list (`backend/requirements.txt`). No
database is required for a pure aggregator/relay — everything is fetched live
and cached briefly in memory. Add a real DB only once you're storing your
*own* data (user accounts, admin-authored content, etc.) rather than relaying
someone else's.

---

## 3. Upstream source patterns you'll run into

### A. Stremio/addon-style catalog APIs
Shape: `GET {base}/catalog/{type}/{id}.json` → `{ "metas": [...] }`, and
`GET {base}/stream/{type}/{id}.json` → `{ "streams": [{ "url": "..." }] }`.
These almost always require a specific `User-Agent` + `Referer` + `Origin`
trio copied from a real mobile client — find it once (network-sniff the
official app), hardcode it as a headers dict, reuse everywhere:

```python
UPSTREAM_HEADERS = {
    "User-Agent": "Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36",
    "Origin": "https://the-origin-that-works.example",
    "Referer": "https://the-origin-that-works.example/",
    "Accept": "application/json, text/plain, */*",
}
```
See `backend/app.py:42` for the real one (`UPSTREAM_HEADERS`).

### B. Bootstrap-list + token-refresh APIs (e.g. "TuloTv" pattern)
A single `bootstrap.json` lists channels with a `stream_url` that embeds a
*short-lived signed token*. Caching the raw bootstrap list is fine (minutes),
but **never cache the resolved token URL** — re-resolve it on every playback
request:
```python
def resolve_tulo_stream_url(stream_url: str) -> str:
    if "get_intlive?" in stream_url:
        r = requests.get(stream_url, headers=TULO_HEADERS, timeout=6)
        return r.json().get("stream_url", stream_url)
    return stream_url
```
Real version: `backend/app.py:148` (`resolve_tulo_stream_url`).

### C. Real paid/official data APIs (e.g. football-data.org, TheSportsDB)
Simple header-based API key, no OAuth:
```python
headers = {"X-Auth-Token": FOOTBALL_DATA_API_KEY}
r = requests.get(f"{BASE_URL}/matches", headers=headers, params=params, timeout=8)
```
Free tiers are rate-limited (10 req/min on football-data.org) — always cache
these aggressively (60s+) and never call them directly from a hot loop.

### D. Zero-auth public sports data (ESPN's site API)
`https://site.api.espn.com/apis/site/v2/sports/...` needs no key at all and is
a great free fallback for live scoreboards/lineups when your paid API doesn't
cover a league. Treat it as unofficial/best-effort — it can change shape
without notice, so always wrap in `try/except` and fall back to your own
generated data (§8).

---

## 4. The HLS rewrite recipe (generalize this)

```python
@app.route("/api/v1/stream/<path:item_id>.m3u8")
def stream_m3u8(item_id):
    streams = fetch_upstream_streams(item_id)          # step 1: fetch with real headers
    manifest = requests.get(streams[0]["url"], headers=UPSTREAM_HEADERS, timeout=8).text

    host = get_base_url()
    rewritten = []
    for line in manifest.splitlines():
        if line.startswith(("http", "/")):              # a segment or sub-playlist reference
            rewritten.append(f"{host}/api/v1/relay/chunk?url={urllib.parse.quote(line)}")
        else:
            rewritten.append(line)                       # #EXTINF etc. — leave untouched

    return Response(
        "\n".join(rewritten),
        mimetype="application/vnd.apple.mpegurl",
        headers={"Cache-Control": "no-cache, no-store", "Access-Control-Allow-Origin": "*"},
    )
```
Real version: `backend/app.py:1398` (`stream_sports_m3u8`).

**Key detail:** only rewrite lines that are actual URLs (`http...` or `/...`).
Every other line (`#EXTM3U`, `#EXT-X-VERSION`, `#EXTINF:...`) must pass through
byte-for-byte or the player's parser breaks.

---

## 5. The DASH + ClearKey DRM recipe

DASH manifests (`.mpd`) sometimes omit `<BaseURL>`, so clients can't resolve
relative segment paths once you've proxied the manifest through a different
host. Inject it:
```python
if "<BaseURL>" not in manifest:
    base_cdn = resolved_url.split("?")[0].rsplit("/", 1)[0] + "/"
    manifest = re.sub(r"(<MPD[^>]*>)", rf"\1\n  <BaseURL>{base_cdn}</BaseURL>", manifest, count=1)
```

For ClearKey DRM (common on IPTV-style DASH feeds), upstream sources usually
hand you a raw `key_id:key` hex pair. Convert it once into every shape a
client-side player might need:
```python
def parse_clearkey(clear_key_str: str) -> dict:
    kid_hex, k_hex = clear_key_str.split(":", 1)
    kid_b64 = base64.urlsafe_b64encode(bytes.fromhex(kid_hex)).decode().rstrip("=")
    k_b64 = base64.urlsafe_b64encode(bytes.fromhex(k_hex)).decode().rstrip("=")
    return {
        "key_id": kid_hex, "key": k_hex,                       # raw hex — for better_player / ExoPlayer
        "shaka_keys": {kid_hex: k_hex},                        # for Shaka Player (web)
        "jwk": {"keys": [{"kty": "oct", "alg": "A128KW", "kid": kid_b64, "k": k_b64}]},
    }
```
Real version: `backend/app.py:75` (`parse_clearkey`). Ship **all three shapes**
in the API response — you don't know in advance which player the client app
uses, and each wants a different format (see §9 for exact client code).

---

## 6. The chunk relay proxy (works for any format)

```python
@app.route("/api/v1/relay/chunk")
def relay_video_chunk():
    target_url = request.args.get("url")
    r = requests.get(target_url, headers=UPSTREAM_HEADERS, stream=True, timeout=12)
    return Response(
        stream_with_context(r.iter_content(chunk_size=65536)),
        status=r.status_code,
        headers={
            "Content-Type": r.headers.get("Content-Type", "video/mp2t"),
            "Access-Control-Allow-Origin": "*",
        },
    )
```
`stream_with_context` + `iter_content` is the important part — it streams
bytes through as they arrive instead of buffering the whole segment in memory,
so this scales fine even on a free-tier 512MB instance.

---

## 7. In-memory TTL cache (no Redis needed at this scale)

```python
class SimpleCache:
    def __init__(self):
        self._cache = {}
        self._lock = threading.Lock()

    def get(self, key):
        with self._lock:
            if key in self._cache:
                val, expires_at = self._cache[key]
                if time.time() < expires_at:
                    return val
                del self._cache[key]
        return None

    def set(self, key, val, ttl_seconds=60):
        with self._lock:
            self._cache[key] = (val, time.time() + ttl_seconds)
```
Real version: `backend/app.py:109`. Tune TTL per endpoint based on how fast
the underlying data actually changes — this project's values are a good
starting point:

| Data | TTL | Why |
| --- | --- | --- |
| Live match scores | 45s | Changes constantly |
| Upcoming fixtures | 180s | Rarely changes within minutes |
| Channel lists | 300s | Static for hours |
| Competitions list | 600s | Essentially static |
| Generated squad/lineup data | 86400s | Deterministic, never needs refreshing |

This cache resets on every deploy/restart — that's fine for a pure relay
(nothing is lost), but if you later add anything a user *creates*, that needs
real persistence, not this.

---

## 8. Graceful degradation: generate plausible fallback data

When a free/public API doesn't have the data you need (e.g. a lineup for a
smaller club), don't show an empty screen or a raw error — **deterministically
generate something plausible** from a seed derived from the input, so the same
team always gets the same fallback (no flicker between requests):
```python
seed = sum(ord(c) for c in team_name)
gk = FALLBACK_POOL["GK"][seed % len(FALLBACK_POOL["GK"])]
```
Real version: `backend/app.py:870` (`generate_fallback_lineup`) and the
matching `generate_match_stats`/`generate_match_events`/`generate_head_to_head`
functions. Always try the real data source first and only fall back on
failure — never let a fallback silently become the primary path.

---

## 9. CORS (do this once, forget about it)

```python
@app.after_request
def add_cors_headers(response):
    response.headers["Access-Control-Allow-Origin"] = "*"
    response.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type, Range, Authorization"
    return response

@app.route("/<path:dummy>", methods=["OPTIONS"])
def handle_options(dummy):
    return "", 204
```
The catch-all `OPTIONS` route matters — without it, browser preflight
requests to *any* route 404 and every fetch from a web client silently fails.

---

## 10. Deployment playbook

**Dockerfile** (works identically on Render/Railway/Koyeb/Fly.io):
```dockerfile
FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app.py .
ENV PORT=8080
EXPOSE 8080
CMD ["sh", "-c", "gunicorn --bind 0.0.0.0:${PORT:-8080} --workers 2 --threads 4 --timeout 60 app:app"]
```
`--workers 2 --threads 4` is a sane default for a free-tier instance (usually
512MB–1GB RAM) — don't raise workers without checking the plan's memory limit,
gunicorn will just get OOM-killed.

**render.yaml** (makes it a true one-click deploy):
```yaml
services:
  - type: web
    name: your-api-name
    runtime: docker
    plan: free
    envVars:
      - key: PORT
        value: 8080
    healthCheckPath: /health
```

**Vercel serverless wrapper** (`api/index.py`), if you want a second free
deploy target with instant cold starts instead of a long-running container:
```python
import sys, os
backend_dir = os.path.join(os.path.dirname(__file__), '..', 'backend')
sys.path.insert(0, backend_dir)
from app import app  # Vercel's Python runtime looks for a WSGI `app` object
```

**Keeping a free-tier instance warm 24/7:** free plans (Render especially)
sleep after ~15 min idle. Point a free cron monitor
([cron-job.org](https://cron-job.org), [UptimeRobot](https://uptimerobot.com))
at `GET /health` every 10 minutes — zero cost, zero cold starts.

**Always implement `/health` first**, before any real routes — every
platform's health-check and your keep-alive cron both need it:
```python
@app.route("/health")
def health():
    return jsonify({"status": "healthy", "timestamp": int(time.time())})
```

---

## 11. Client-side playback cheatsheet

| Platform | Package | HLS | DASH + ClearKey |
| --- | --- | --- | --- |
| Expo/React Native | `expo-video` | ✅ `contentFit="cover"` | not supported — use `react-native-video` instead |
| React Native (bare) | `react-native-video` | ✅ | ✅ (pass `drm: { type: 'clearkey', ... }`) |
| Flutter | `video_player` + `chewie` | ✅ | — |
| Flutter (DRM) | `better_player` | ✅ | ✅ `BetterPlayerDrmConfiguration(drmType: clearKey, clearKey: {...})` |
| Android native/Compose | Media3 `ExoPlayer` | ✅ `MimeTypes.APPLICATION_M3U8` | ✅ via `ClearKeyUtil`/`DrmSessionManager` |
| Web | `shaka-player` | ✅ | ✅ `player.configure({ drm: { clearKeys: {...} } })` |

Full working code for every row above already exists in
[`backend/CLIENT_INTEGRATION.md`](CLIENT_INTEGRATION.md) — copy from there, not
from scratch.

---

## 12. New-project checklist

1. `flask`, `requests`, `gunicorn` + `ProxyFix` — copy `app.py`'s top boilerplate.
2. `/health` route first.
3. `SimpleCache` class, pick TTLs per endpoint (§7).
4. One `UPSTREAM_HEADERS` dict per upstream source that needs spoofed headers.
5. Catalog/list endpoints: fetch → normalize shape → cache → return.
6. Playback endpoints: fetch manifest with real headers → rewrite URLs through
   your own `/relay/chunk` → return with correct `mimetype`.
7. CORS `after_request` hook + catch-all `OPTIONS`.
8. `Dockerfile` + `render.yaml` (or equivalent) + `/health` as the healthcheck path.
9. Set up a free cron monitor against `/health` if deploying to a sleep-prone free tier.
10. Write the client integration doc (model after `CLIENT_INTEGRATION.md`) so whoever
    builds the app doesn't have to reverse-engineer your API shape.

---

## 13. Gotchas learned the hard way

- **Don't cache signed/tokenized stream URLs** — only cache the *catalog*
  metadata around them; resolve the actual playable URL fresh per request.
- **Preserve non-URL manifest lines exactly** when rewriting HLS/DASH — a
  single mangled `#EXT-X-KEY` or `#EXTINF` line breaks playback silently on
  some players and loudly on others.
- **Timeouts on every `requests` call** (`timeout=5–12`) — a hung upstream
  without a timeout will eventually exhaust your gunicorn worker pool and take
  the whole API down for every user, not just the one slow request.
- **`stream_with_context` for chunk relays**, never `response.content` — the
  latter buffers the entire video segment in RAM before sending anything.
- **A free-tier rate-limited API (football-data.org etc.) needs a longer TTL
  than you think** — 60s feels aggressive until you hit the 10-req/min wall
  during testing.
