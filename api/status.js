const SERVICES = {
  main: { name: "Main Website", url: "https://beyond-smp.com" },
  events: { name: "Events", url: "https://events.beyond-smp.com" },
  help: { name: "Help Centre", url: "https://help.beyond-smp.com" },
  apply: { name: "Applications", url: "https://apply.beyond-smp.com" },
  staff: { name: "Staff Portal", url: "https://staff.beyond-smp.com" },
  appeals: { name: "Appeals", url: "https://appeals.beyond-smp.com" },
  rules: { name: "Rules", url: "https://rules.beyond-smp.com" },
  court: { name: "In-Game Court", url: "https://court.beyond-smp.com" },
  licensing: { name: "Licensing", url: "https://licensing.beyond-smp.com" },
  agreements: { name: "Staff Agreements", url: "https://agreements.beyond-smp.com" }
};
export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const checkedAt = new Date().toISOString();
  const services = {};
  await Promise.all(Object.entries(SERVICES).map(async ([key, service]) => {
    const start = Date.now();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(service.url, { method: "GET", redirect: "follow", signal: controller.signal, headers: { "User-Agent": "BeyondSMP-Status/1.0" } });
      services[key] = { name: service.name, state: response.ok ? "operational" : "offline", status: response.status, latency_ms: Date.now() - start, checked_at: checkedAt };
    } catch (error) {
      services[key] = { name: service.name, state: "error", status: null, latency_ms: null, checked_at: checkedAt };
    } finally { clearTimeout(timeout); }
  }));
  return res.status(200).setHeader("Cache-Control", "no-store").json({ checked_at: checkedAt, services });
}
