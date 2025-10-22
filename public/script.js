async function fetchJSON(url, opts) {
  const res = await fetch(url, opts);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

function renderResult(out) {
  const badge = out.cacheHit ? '<span class="badge hit">CACHE HIT</span>' : '<span class="badge miss">CACHE MISS</span>';
  const sim = out.similarity ? `\nSimilarity: ${out.similarity.toFixed(4)}` : '';
  return `${badge}\nSource: ${out.source}${sim}\n\nResponse:\n${out.response}`;
}

async function refreshCache() {
  const cache = await fetchJSON('/api/cache');
  const list = cache.entries.map(e => `• ${new Date(e.createdAt).toLocaleTimeString()} | sim target via stored | prompt: "${e.prompt}"`).join('\n');
  document.getElementById('cache').innerText = `Cache entries: ${cache.entries.length}\n${list}`;
}

async function send() {
  const prompt = document.getElementById('prompt').value.trim();
  const threshold = parseFloat(document.getElementById('threshold').value || '0.9');
  const topK = parseInt(document.getElementById('topK').value || '3', 10);
  const out = await fetchJSON('/api/query', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, threshold, topK })
  });
  document.getElementById('results').innerText = renderResult(out);
  await refreshCache();
}

async function clearAll() {
  await fetchJSON('/api/cache', { method: 'DELETE' });
  await refreshCache();
}

function wireExamples() {
  document.querySelectorAll('.examples button').forEach(btn => {
    btn.addEventListener('click', () => {
      document.getElementById('prompt').value = btn.dataset.prompt;
    });
  });
}

async function init() {
  wireExamples();
  document.getElementById('send').addEventListener('click', send);
  document.getElementById('clear').addEventListener('click', clearAll);
  await refreshCache();
}

init();
