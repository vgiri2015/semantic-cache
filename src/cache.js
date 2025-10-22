import fs from 'fs';
import path from 'path';

const CACHE_DIR = path.resolve('./data');
const CACHE_FILE = path.join(CACHE_DIR, 'cache.json');

let cache = {
  // entries: [{ id, prompt, embedding: number[], response, createdAt }]
  entries: []
};

export async function ensureCacheLoaded() {
  try {
    if (!fs.existsSync(CACHE_DIR)) fs.mkdirSync(CACHE_DIR, { recursive: true });
    if (!fs.existsSync(CACHE_FILE)) {
      fs.writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 2));
      return;
    }
    const raw = fs.readFileSync(CACHE_FILE, 'utf8');
    cache = JSON.parse(raw || '{"entries":[]}');
    if (!Array.isArray(cache.entries)) cache.entries = [];
  } catch (e) {
    console.warn('Failed to load cache, starting fresh.', e);
    cache = { entries: [] };
  }
}

function saveCache() {
  fs.writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 2));
}

export function getCacheSnapshot() {
  return cache;
}

export function clearCache() {
  cache = { entries: [] };
  saveCache();
}

function cosineSimilarity(a, b) {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) {
    const va = a[i];
    const vb = b[i];
    dot += va * vb;
    na += va * va;
    nb += vb * vb;
  }
  const denom = Math.sqrt(na) * Math.sqrt(nb) || 1e-12;
  return dot / denom;
}

export function semanticLookup(queryEmbedding, { threshold = 0.9, topK = 3 } = {}) {
  if (!cache.entries.length) return null;
  const scored = cache.entries.map((entry) => ({
    entry,
    similarity: cosineSimilarity(queryEmbedding, entry.embedding)
  })).sort((a, b) => b.similarity - a.similarity);

  const top = scored.slice(0, topK);
  const best = top[0];
  if (best && best.similarity >= threshold) return best;
  return null;
}

export function upsertCacheEntry({ prompt, embedding, response }) {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  cache.entries.push({ id, prompt, embedding, response, createdAt: new Date().toISOString() });
  saveCache();
  return id;
}
