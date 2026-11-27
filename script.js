(() => {
  const config = window.BEYOND_STATUS_CONFIG || {};
  const refreshButton = document.getElementById("refresh-button");

  const els = {
    overall: document.getElementById("overall-status"),
    overallTitle: document.getElementById("overall-title"),
    overallDetail: document.getElementById("overall-detail"),

    mcCard: document.getElementById("card-minecraft"),
    mcPlayers: document.getElementById("minecraft-players"),
    mcVersion: document.getElementById("minecraft-version"),
    mcPing: document.getElementById("minecraft-ping"),
    mcNote: document.getElementById("minecraft-note"),
    mcChecked: document.getElementById("minecraft-checked"),

    mcIcon: document.getElementById("minecraft-state-icon"),
    mcEyebrow: document.getElementById("minecraft-eyebrow"),
    mcTitle: document.getElementById("minecraft-state-title"),
    mcText: document.getElementById("minecraft-state-text"),
    mcDetailPlayers: document.getElementById("mc-detail-players"),
    mcDetailCapacity: document.getElementById("mc-detail-capacity"),
    mcDetailVersion: document.getElementById("mc-detail-version"),
    mcDetailPing: document.getElementById("mc-detail-ping"),
    mcDetailChecked: document.getElementById("mc-detail-checked"),
    mcMotd: document.getElementById("mc-motd"),

    pageChecked: document.getElementById("page-checked")
  };

  let minecraftState = "unconfigured";

  function formatTime(date = new Date()) {
    return new Intl.DateTimeFormat(undefined, {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    }).format(date);
  }

  function setCardState(card, state, label) {
    card.dataset.state = state;
    const pill = card.querySelector(".state-pill");
    if (pill) pill.textContent = label;
  }

  function setOverall(state, title, detail) {
    els.overall.dataset.state = state;
    els.overallTitle.textContent = title;
    els.overallDetail.textContent = detail;
  }

  function resetMinecraftFields() {
    els.mcPlayers.textContent = "—";
    els.mcVersion.textContent = "—";
    els.mcPing.textContent = "—";
    els.mcDetailPlayers.textContent = "—";
    els.mcDetailCapacity.textContent = "—";
    els.mcDetailVersion.textContent = "—";
    els.mcDetailPing.textContent = "—";
    els.mcDetailChecked.textContent = "—";
    els.mcChecked.textContent = "Not checked";
    els.mcMotd.textContent = "Not available until the server monitor is connected.";
  }

  function showUnconfigured() {
    minecraftState = "unconfigured";
    setCardState(els.mcCard, "unconfigured", "NOT CONFIGURED");
    resetMinecraftFields();

    els.mcIcon.textContent = "?";
    els.mcEyebrow.textContent = "MONITORING SETUP";
    els.mcTitle.textContent = "SERVER ADDRESS NOT CONFIGURED";
    els.mcText.textContent =
      "No Minecraft server address has been supplied yet, so this page will not pretend the server is online or offline.";
    els.mcNote.textContent = "Monitoring is ready to connect.";
    setOverall("loading", "MONITORING SETUP INCOMPLETE", "Minecraft server address has not been configured.");
  }

  function showLoading() {
    minecraftState = "loading";
    setCardState(els.mcCard, "checking", "CHECKING");
    els.mcIcon.textContent = "…";
    els.mcEyebrow.textContent = "LIVE GAME SERVICE";
    els.mcTitle.textContent = "CHECKING MINECRAFT SERVER";
    els.mcText.textContent = "Contacting the configured status endpoint…";
    els.mcNote.textContent = "Fetching live information…";
    setOverall("loading", "CHECKING SYSTEMS", "Updating Minecraft server status…");
  }

  function showOffline(checkedAt, message = "The configured status endpoint reports that the server is offline.") {
    minecraftState = "offline";
    setCardState(els.mcCard, "offline", "OFFLINE");
    resetMinecraftFields();

    els.mcIcon.textContent = "×";
    els.mcEyebrow.textContent = "LIVE GAME SERVICE";
    els.mcTitle.textContent = "MINECRAFT SERVER OFFLINE";
    els.mcText.textContent = message;
    els.mcNote.textContent = "Server is offline.";
    els.mcChecked.textContent = `Checked ${formatTime(checkedAt)}`;
    els.mcDetailChecked.textContent = formatTime(checkedAt);
    els.mcMotd.textContent = "Not available while the server is offline.";
    setOverall("offline", "MINECRAFT SERVER OFFLINE", "The status monitor returned an offline state.");
  }

  function cleanText(value) {
    if (value === null || value === undefined) return null;
    return String(value).replace(/\u00a7[0-9A-FK-OR]/gi, "").trim();
  }

  function normaliseMcStatus(data, checkedAt) {
    // mcstatus.io shape
    if (typeof data.online === "boolean") {
      return {
        online: data.online,
        playersOnline: data.players?.online ?? null,
        playersMax: data.players?.max ?? null,
        version: data.version?.name_clean ?? data.version?.name ?? null,
        ping: data.latency ?? data.ping ?? null,
        motd: cleanText(data.motd?.clean ?? data.motd?.raw ?? null),
        checkedAt
      };
    }

    // mcsrvstat.us-style shape, useful if a custom proxy is used later.
    return {
      online: data.online === true,
      playersOnline: data.players?.online ?? null,
      playersMax: data.players?.max ?? null,
      version: data.version ?? data.protocol?.name ?? null,
      ping: data.ping ?? null,
      motd: cleanText(data.motd?.clean?.join?.("\n") ?? data.motd?.clean ?? data.motd?.raw ?? null),
      checkedAt
    };
  }

  async function fetchMinecraft() {
    if (!config.SERVER_ADDRESS) {
      showUnconfigured();
      return;
    }

    showLoading();

    const checkedAt = new Date();
    let url;

    if (config.API_MODE === "custom") {
      if (!config.CUSTOM_API_URL) {
        throw new Error("Custom API mode is enabled, but CUSTOM_API_URL is empty.");
      }
      const separator = config.CUSTOM_API_URL.includes("?") ? "&" : "?";
      url = `${config.CUSTOM_API_URL}${separator}address=${encodeURIComponent(config.SERVER_ADDRESS)}`;
    } else {
      // mcstatus.io's Java status endpoint.
      url = `https://api.mcstatus.io/v2/status/java/${encodeURIComponent(config.SERVER_ADDRESS)}`;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    try {
      const response = await fetch(url, {
        method: "GET",
        headers: { "Accept": "application/json" },
        cache: "no-store",
        signal: controller.signal
      });

      if (!response.ok) {
        throw new Error(`Status API returned HTTP ${response.status}.`);
      }

      const data = await response.json();
      const extraResults = renderAdditionalServices(data);
      const result = normaliseMcStatus(data, checkedAt);

      if (!result.online) {
        showOffline(checkedAt);
        return;
      }

      minecraftState = "operational";
      setCardState(els.mcCard, "operational", "ONLINE");

      const players = result.playersOnline ?? "—";
      const max = result.playersMax ?? "—";
      const version = result.version || "—";
      const ping = result.ping !== null && result.ping !== undefined ? `${Math.round(result.ping)} ms` : "—";

      els.mcPlayers.textContent = `${players}/${max}`;
      els.mcVersion.textContent = version;
      els.mcPing.textContent = ping;
      els.mcNote.textContent = "Live server information retrieved.";
      els.mcChecked.textContent = `Checked ${formatTime(checkedAt)}`;

      els.mcIcon.textContent = "✓";
      els.mcEyebrow.textContent = "LIVE GAME SERVICE";
      els.mcTitle.textContent = "MINECRAFT SERVER ONLINE";
      els.mcText.textContent = "The configured status monitor reports that the Minecraft server is reachable.";

      els.mcDetailPlayers.textContent = players;
      els.mcDetailCapacity.textContent = max;
      els.mcDetailVersion.textContent = version;
      els.mcDetailPing.textContent = ping;
      els.mcDetailChecked.textContent = formatTime(checkedAt);
      els.mcMotd.textContent = result.motd || "MOTD not supplied by the server.";

      setOverall("operational", "MINECRAFT SERVER ONLINE", "Live Minecraft status was retrieved successfully.");
    } finally {
      clearTimeout(timeout);
    }
  }

  function showError(error) {
    minecraftState = "error";
    setCardState(els.mcCard, "offline", "ERROR");
    els.mcIcon.textContent = "!";
    els.mcEyebrow.textContent = "STATUS MONITOR";
    els.mcTitle.textContent = "STATUS CHECK FAILED";
    els.mcText.textContent =
      "The website could not retrieve the configured status endpoint. No online/offline result has been invented.";
    els.mcNote.textContent = error?.message || "Unknown status error.";
    els.mcChecked.textContent = `Attempted ${formatTime()}`;
    setOverall("offline", "STATUS CHECK FAILED", "The live Minecraft check could not be completed.");
  }


  async function checkWebsiteService(key, cardId, statusId, latencyId, checkedId, statusData) {
    const service = config.SERVICES?.[key];
    const card = document.getElementById(cardId);
    if (!service || !card) return { state: "unconfigured" };

    const statusEl = document.getElementById(statusId);
    const latencyEl = document.getElementById(latencyId);
    const checkedEl = document.getElementById(checkedId);
    const result = statusData?.services?.[key];

    if (!result || result.state === "unconfigured") {
      setCardState(card, "unconfigured", "NOT MONITORED");
      statusEl.textContent = "Not monitored";
      latencyEl.textContent = "—";
      checkedEl.textContent = "—";
      return { state: "unconfigured" };
    }

    if (result.state === "operational") {
      setCardState(card, "operational", "OPERATIONAL");
      statusEl.textContent = "Operational";
      latencyEl.textContent = result.latency_ms != null ? `${Math.round(result.latency_ms)} ms` : "—";
      checkedEl.textContent = result.checked_at ? formatTime(new Date(result.checked_at)) : "—";
      return { state: "operational" };
    }

    setCardState(card, "offline", result.state === "error" ? "ERROR" : "OFFLINE");
    statusEl.textContent = result.state === "error" ? "Check failed" : "Offline";
    latencyEl.textContent = "—";
    checkedEl.textContent = result.checked_at ? formatTime(new Date(result.checked_at)) : "—";
    return { state: result.state === "error" ? "error" : "offline" };
  }

  function renderAdditionalServices(data) {
    const grid = document.querySelector(".service-grid");
    if (!grid) return [];
    const extras = Object.entries(config.SERVICES || {}).filter(([key]) => !["main", "events"].includes(key));
    return extras.map(([key, service]) => {
      const result = data?.services?.[key] || { state: "unconfigured" };
      let label = "NOT MONITORED";
      let detail = "Monitoring data is not available.";
      if (result.state === "operational") { label = "OPERATIONAL"; detail = "Responding normally."; }
      else if (result.state === "offline") { label = "OFFLINE"; detail = "The website returned an unsuccessful response."; }
      else if (result.state === "error") { label = "CHECK FAILED"; detail = "The monitor could not reach this website."; }
      let card = document.getElementById("card-" + key);
      if (!card) {
        card = document.createElement("article");
        card.className = "status-card";
        card.id = "card-" + key;
        card.innerHTML = '<div class="card-top"><span class="card-icon">🌐</span><span class="state-pill"></span></div><h3></h3><p class="card-description">Website availability and response time.</p><div class="service-metrics"><div><span>STATUS</span><strong class="extra-status"></strong></div><div><span>RESPONSE</span><strong class="extra-latency"></strong></div></div><div class="card-footer"><a target="_blank" rel="noopener">Open website →</a><span class="extra-checked"></span></div>';
        grid.appendChild(card);
      }
      card.querySelector("h3").textContent = service.name.toUpperCase();
      card.querySelector(".state-pill").textContent = label;
      card.querySelector(".extra-status").textContent = result.state === "operational" ? "Operational" : result.state === "offline" ? "Offline" : result.state === "error" ? "Check failed" : "Not monitored";
      card.querySelector(".extra-latency").textContent = result.latency_ms != null ? Math.round(result.latency_ms) + " ms" : "—";
      card.querySelector(".extra-checked").textContent = result.checked_at ? "Checked " + formatTime(new Date(result.checked_at)) : "—";
      card.querySelector("a").href = service.url;
      card.dataset.state = result.state || "unconfigured";
      return { state: result.state || "unconfigured" };
    });
  }

  async function checkServices() {
    try {
      const response = await fetch(`${config.SERVICE_STATUS_FILE || "status.json"}?t=${Date.now()}`, {
        cache: "no-store",
        headers: { "Accept": "application/json" }
      });
      if (!response.ok) throw new Error(`Status file returned HTTP ${response.status}.`);

      const data = await response.json();

      const results = await Promise.all([
        checkWebsiteService("main", "card-main", "main-status", "main-latency", "main-checked", data),
        checkWebsiteService("events", "card-events", "events-status", "events-latency", "events-checked", data)
      ]);

      if (data.checked_at) {
        const checkedAt = new Date(data.checked_at);
        if (!Number.isNaN(checkedAt.getTime())) {
          els.pageChecked.textContent = `Monitor checked ${formatTime(checkedAt)}`;
        }
      }

      const realResults = [...results, ...extraResults].filter(r => r.state !== "unconfigured");
      if (!realResults.length) return;

      if (realResults.some(r => r.state === "offline" || r.state === "error")) {
        setOverall("offline", "SOME SYSTEMS NEED ATTENTION", "One or more monitored websites are unavailable.");
      } else if (realResults.every(r => r.state === "operational") && minecraftState === "unconfigured") {
        setOverall("operational", "ALL MONITORED WEBSITES OPERATIONAL", "The latest automated checks are responding normally.");
      }
    } catch (error) {
      console.error("Website status file could not be loaded", error);
      setOverall("offline", "STATUS DATA UNAVAILABLE", "The latest automated website checks could not be loaded.");
    }
  }

  async function refresh() {
    refreshButton.disabled = true;
    refreshButton.textContent = "CHECKING…";
    els.pageChecked.textContent = formatTime();

    try {
      await fetchMinecraft();
      await checkServices();
    } catch (error) {
      console.error(error);
      showError(error);
    } finally {
      refreshButton.disabled = false;
      refreshButton.textContent = "REFRESH STATUS";
    }
  }

  refreshButton.addEventListener("click", refresh);

  showUnconfigured();
  els.pageChecked.textContent = formatTime();

  if (config.SERVER_ADDRESS) {
    refresh();
    const interval = Number(config.REFRESH_INTERVAL_MS || 60000);
    if (interval >= 30000) {
      window.setInterval(refresh, interval);
    }
  }
})();
