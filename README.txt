BEYOND SMP STATUS — V1
========================

This repository is the dedicated status website for:

https://status.beyond-smp.com

It is designed for GitHub Pages and intentionally does NOT invent live server data.

FILES
-----

index.html
    Main status page.

style.css
    Beyond SMP styling, matching the main website's dark / cream / gold identity.

script.js
    Live status logic, loading/error/offline states, refresh button and polling.

config.js
    The only configuration file you should normally need to edit.

logo.png
    The Beyond SMP logo.

CNAME
    Custom GitHub Pages domain: status.beyond-smp.com


HOW THE MINECRAFT STATUS ARCHITECTURE WORKS
-------------------------------------------

The intended architecture is:

    Minecraft Server
          ↓
    Status API / monitor
          ↓
    status.beyond-smp.com
          ↓
    GitHub Pages frontend

GitHub Pages itself is static hosting. The browser therefore needs a web-accessible
status endpoint to retrieve Minecraft information.

The frontend is already prepared for this:

1. Set SERVER_ADDRESS in config.js to the real Minecraft server address.
2. The default API mode uses mcstatus.io's Java status endpoint.
3. If you later want your own backend/proxy, set:
       API_MODE: "custom"
       CUSTOM_API_URL: "https://your-api.example/status"
4. The custom endpoint can return a normalized JSON object and the frontend will
   use it without changing the page design.

IMPORTANT CORS NOTE
-------------------

A browser can only call a remote API if that API permits browser cross-origin
requests (CORS). If the chosen Minecraft API does not allow this, do NOT try to
work around it from the browser.

Instead, use a small backend/proxy endpoint that fetches the Minecraft status
server-side and exposes only the status JSON to this website.

That backend can later become the authoritative Beyond SMP monitoring endpoint.

LIVE DATA
---------

The page deliberately starts with:

    SERVER_ADDRESS: ""

That means the site shows:

    SERVER ADDRESS NOT CONFIGURED

It does not claim that the Minecraft server is online or offline.

Once the real server exists, change the address in config.js and redeploy.

SUPPORTED LIVE FIELDS
---------------------

The frontend can display:

- Online / Offline
- Current players
- Maximum players
- Server version
- Latency/ping when supplied by the API
- Last checked time
- MOTD when supplied by the API

REFRESHING
----------

The Refresh Status button performs a new check.

When SERVER_ADDRESS is configured, the page also refreshes automatically using
REFRESH_INTERVAL_MS from config.js. The default is 60 seconds.

STATUS HISTORY
--------------

The visible history area is intentionally empty for now.

A real uptime percentage/history should come from a monitoring system that stores
checks over time. Browser-only local history would not represent the site's actual
global uptime, so this version does not fake an uptime graph.

SERVICE CARDS
-------------

Discord, Main Website and Events Website are currently marked:

    NOT MONITORED

They have working links, but they are not falsely reported as operational.

Later, each service can be connected to a real health endpoint. The overall status
logic can then be expanded to include those services.

CURRENT API RESEARCH
--------------------

Two suitable approaches were investigated:

1. mcstatus.io
   - Provides a documented Java status REST endpoint.
   - Its documented response includes online state, players, version, MOTD,
     retrieval timestamps and other server information.
   - It also has caching and rate limits.

2. mcsrvstat.us
   - Provides a simple Minecraft server status API.
   - Its API documentation describes online/offline, players, version, MOTD and
     other useful fields.
   - Its API requires a descriptive User-Agent header, which is awkward for a
     browser-only GitHub Pages request, so this project does not depend on it
     directly.

For a long-term Beyond SMP setup, a small controlled monitoring endpoint is likely
the cleanest architecture because it can also provide service health checks and
persistent uptime history.

DO NOT put secrets in this GitHub Pages repository.
GitHub Pages code is public. If a future API requires a private token, put the
token on the server-side proxy, not in config.js.


WEBSITE MONITORING (V2)
-----------------------

The Main Website and Events Website cards are now wired for real monitoring,
but they remain "NOT MONITORED" until SERVICE_API_URL is configured.

Why not just fetch the sites directly from browser JavaScript?

GitHub Pages runs the page in a visitor's browser. Browsers enforce CORS for
cross-origin fetch requests, and a normal website cannot reliably use a random
site as a health-check API. A proper monitor/proxy is therefore the right
architecture.

When ready, create a small HTTPS endpoint such as:

    https://api.beyond-smp.com/check

It can accept:

    ?url=https://beyond-smp.com

and return:

    {
      "ok": true,
      "status": 200,
      "latency_ms": 123,
      "checked_at": "2026-08-09T19:30:00Z"
    }

Then set SERVICE_API_URL in config.js.

The same endpoint can monitor both:
- https://beyond-smp.com
- https://events.beyond-smp.com

The frontend already handles:
- loading/checking state
- operational state
- offline state
- error state
- response time
- last checked time
- automatic refresh

It still does not claim anything is live until the endpoint is connected.

\n\nWEBSITE MONITORING — V3
------------------------
The Main Website and Events Website are now checked automatically by GitHub Actions.

Architecture:
    Websites -> GitHub Actions -> status.json -> status.beyond-smp.com

The checks happen server-side, avoiding browser CORS problems. The scheduled
workflow runs every 5 minutes (GitHub may delay scheduled runs). The Status
page's Refresh button reloads the latest published result; it does not pretend
to perform a fresh browser-side health check.

To enable:
1. Upload the ZIP contents to the root of the Status repository.
2. Commit/push.
3. Open GitHub Actions -> Website Status Monitor.
4. Run it manually once with "Run workflow".

After the first successful run, status.json contains real HTTP status,
response time and last-checked timestamps for both websites.

No live data is invented before the workflow has run.
