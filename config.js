/*
  Beyond SMP Status configuration
  --------------------------------
  GitHub Pages is static hosting, so the browser cannot reliably perform
  cross-origin health checks against arbitrary websites.

  The service monitor is therefore prepared for a small CORS-enabled
  status endpoint. Until that endpoint exists, the cards remain
  "NOT MONITORED" rather than inventing an operational state.

  Once a backend/proxy exists, set SERVICE_API_URL to it. It should accept:
      ?url=https%3A%2F%2Fbeyond-smp.com

  and return JSON in this shape:
      {
        "ok": true,
        "status": 200,
        "latency_ms": 123,
        "checked_at": "2026-08-09T19:30:00Z"
      }

  The same endpoint can later monitor Discord and other services.
*/

window.BEYOND_STATUS_CONFIG = {
  SERVER_ADDRESS: "",
  API_MODE: "mcstatus",
  CUSTOM_API_URL: "",
  REFRESH_INTERVAL_MS: 60000,

  // Leave empty until a CORS-enabled monitoring endpoint exists.
  SERVICE_API_URL: "",

  SERVICES: {
    main: {
      name: "Main Website",
      url: "https://beyond-smp.com"
    },
    events: {
      name: "Events Website",
      url: "https://events.beyond-smp.com"
    }
  }
};
