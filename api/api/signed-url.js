const AGENT_ID = "agent_5301mb0drne1eywa5ytj3tph94qg";

export default async function handler(req, res) {
  const origin = req.headers.origin || "";
  if (origin && !origin.includes("sonis-cafe-calling-agent.vercel.app") && !origin.includes("localhost")) {
    return res.status(403).json({ error: "Unauthorized origin" });
  }

  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "ELEVENLABS_API_KEY not configured on server" });
  }

  try {
    const response = await fetch(
      `https://elevenlabs.io{AGENT_ID}`,
      { headers: { "xi-api-key": apiKey } }
    );
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json(data);
    return res.status(200).json({ signedUrl: data.signed_url });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
