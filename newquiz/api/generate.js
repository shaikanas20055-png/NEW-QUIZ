export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Allow', 'POST');
    res.end('Method Not Allowed');
    return;
  }

  const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY || '';
  if (!ANTHROPIC_API_KEY) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: { message: 'ANTHROPIC_API_KEY is not set. Add it in Vercel project environment variables.' } }));
    return;
  }

  const getBody = () => new Promise((resolve) => {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try { resolve(JSON.parse(body || '{}')); } catch { resolve({}); }
    });
  });

  const payload = await getBody();

  const anthropicBody = JSON.stringify({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 4000,
    messages: payload.messages || []
  });

  try {
    const fetchRes = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: anthropicBody
    });

    const text = await fetchRes.text();
    res.statusCode = fetchRes.status;
    res.setHeader('Content-Type', 'application/json');
    res.end(text);
  } catch (err) {
    res.statusCode = 502;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: { message: 'Failed to reach Anthropic API: ' + err.message } }));
  }
}
