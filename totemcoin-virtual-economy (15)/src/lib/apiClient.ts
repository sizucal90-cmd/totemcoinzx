export async function apiFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const token = localStorage.getItem('totem_token');
  const headers = new Headers(options.headers || {});
  
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  
  if (!headers.has('Content-Type') && options.body && typeof options.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }

  try {
    const res = await fetch(url, {
      cache: 'no-store',
      ...options,
      headers,
    });

    // Safely wrap res.json() to prevent "Unexpected token 'R', Rate exceeded. is not valid JSON" crashes
    const originalJson = res.json.bind(res);
    res.json = async () => {
      try {
        const text = await res.clone().text();
        if (!text || !text.trim()) return {};
        try {
          return JSON.parse(text);
        } catch {
          console.warn(`[apiFetch] Non-JSON response received from ${url}:`, text);
          return { error: text.includes('Rate exceeded') ? 'Rate limit exceeded. Please wait a moment.' : text };
        }
      } catch (e) {
        return { error: 'Failed to parse response body' };
      }
    };

    return res;
  } catch (err: any) {
    console.warn(`[apiFetch] Network error for ${url}:`, err);
    // Return a mock response with json() method so UI handles it gracefully
    return new Response(JSON.stringify({ error: err.message || 'Network request failed' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

