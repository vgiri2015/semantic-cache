import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { ensureCacheLoaded, semanticLookup, upsertCacheEntry, getCacheSnapshot, clearCache } from './src/cache.js';
import { getEmbedding, chatComplete, EMBEDDING_MODEL } from './src/openai.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// static frontend
app.use(express.static(path.join(__dirname, 'public')));

// health
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, embeddingModel: EMBEDDING_MODEL });
});

// get cache
app.get('/api/cache', (_req, res) => {
  res.json(getCacheSnapshot());
});

// clear cache
app.delete('/api/cache', (_req, res) => {
  clearCache();
  res.json({ cleared: true });
});

// query endpoint demonstrating semantic cache -> LLM fallback
app.post('/api/query', async (req, res) => {
  try {
    const { prompt, threshold = 0.90, topK = 3, system = 'You are a helpful assistant.' } = req.body || {};
    if (!prompt || typeof prompt !== 'string') {
      return res.status(400).json({ error: 'prompt (string) is required' });
    }

    const embedding = await getEmbedding(prompt);

    const match = semanticLookup(embedding, { threshold, topK });
    if (match) {
      return res.json({
        source: 'cache',
        cacheHit: true,
        similarity: match.similarity,
        matchedPrompt: match.entry.prompt,
        response: match.entry.response,
        prompt
      });
    }

    // Cache miss -> call LLM
    const llmResponse = await chatComplete(system, prompt);

    upsertCacheEntry({ prompt, embedding, response: llmResponse });

    res.json({
      source: 'llm',
      cacheHit: false,
      similarity: 0,
      matchedPrompt: null,
      response: llmResponse,
      prompt
    });
  } catch (err) {
    console.error('Error in /api/query', err);
    res.status(500).json({ error: err.message || 'Server error' });
  }
});

const PORT = process.env.PORT || 3000;

await ensureCacheLoaded();

app.listen(PORT, () => {
  console.log(`Semantic caching demo running at http://localhost:${PORT}`);
});
