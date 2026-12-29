const AGENT_ID = "agent_5301mb0drne1eywa5ytj3tph94qg";

module.exports = async function handler(req, res) {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "Missing ELEVENLABS_API_KEY in Vercel Environment Variables" });
  }

  const endpoint = [
    "https:/",
    "api.elevenlabs.io",
    "v1",
    "convai",
    "conversation",
    `get-signed-url?agent_id=${AGENT_ID}`
  ].join("/");

  try {
    const response = await fetch(endpoint, {
      method: "GET",
      headers: { "xi-api-key": apiKey }
    });
    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({ error: data.detail?.message || JSON.stringify(data) });
    }
    return res.status(200).json({ signedUrl: data.signed_url });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
