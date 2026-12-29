const N8N_BASE = ["https:/", "sadis.app.n8n.cloud", "webhook"].join("/");
const GAS_URL  = "PASTE_YOUR_FULL_GOOGLE_APPS_SCRIPT_EXEC_URL";

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(200).end();

  const isGet = req.method === "GET";
  const n8nEndpoint = isGet ? `${N8N_BASE}/live-desk-data` : `${N8N_BASE}/check-table`;

  let forwardBody = req.body;
  if (!isGet && req.body && !req.body.message) {
    const toolName = (req.body.email || req.body.table) ? "book_table" : "check_table";
    forwardBody = {
      message: {
        toolCalls: [
          {
            id: `el-${Date.now()}`,
            function: {
              name: toolName,
              arguments: req.body
            }
          }
        ]
      }
    };
  }

  // 1. Primary: Run n8n Cloud workflow first while active
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const n8nRes = await fetch(n8nEndpoint, {
      method: req.method,
      headers: { "Content-Type": "application/json" },
      body: isGet ? undefined : JSON.stringify(forwardBody),
      signal: controller.signal
    });
    clearTimeout(timer);

    if (n8nRes.ok) {
      const data = await n8nRes.json();
      const spokenResult = data?.results?.[0]?.result;
      return res.status(200).json(spokenResult ? { ...data, result: spokenResult } : data);
    }
  } catch (err) {
    // n8n expired, timed out, or unavailable -> fall through to Google Apps Script
  }

  // 2. Fallback: Forever-free Google Apps Script backup
  try {
    const gasRes = await fetch(GAS_URL, {
      method: req.method,
      headers: { "Content-Type": "application/json" },
      body: isGet ? undefined : JSON.stringify(forwardBody),
      redirect: "follow"
    });
    const gasData = await gasRes.json();
    const spokenResult = gasData?.results?.[0]?.result;
    return res.status(200).json(spokenResult ? { ...gasData, result: spokenResult } : gasData);
  } catch (err) {
    return res.status(502).json({ error: "Both primary n8n and fallback failed", details: err.message });
  }
};
