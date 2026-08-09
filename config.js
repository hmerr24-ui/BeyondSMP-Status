/*
  Beyond SMP Status configuration

  This site is static and hosted by GitHub Pages.

  When the Minecraft server exists, set SERVER_ADDRESS to the real Java server
  address, for example:
      "play.beyond-smp.com"
  or:
      "play.beyond-smp.com:25565"

  API modes:
  - "mcstatus": uses the public mcstatus.io REST endpoint.
  - "custom": uses your own CORS-enabled JSON endpoint.

  A custom endpoint is recommended long-term if you want complete control over
  monitoring, history, caching and service checks.

  IMPORTANT:
  Leave SERVER_ADDRESS empty until the real server exists. The UI will then
  show "Server address not configured" rather than inventing an online/offline state.
*/

window.BEYOND_STATUS_CONFIG = {
  SERVER_ADDRESS: "",
  API_MODE: "mcstatus",

  // Used only when API_MODE is "custom".
  // Your endpoint should return the normalized shape described in README.txt.
  CUSTOM_API_URL: "",

  // Refreshes the live Minecraft check automatically.
  REFRESH_INTERVAL_MS: 60000,

  // Set this to true once you have connected real service-health endpoints.
  ENABLE_SERVICE_MONITORING: false
};
