import OpenAI from 'openai';
import dotenv from 'dotenv';

dotenv.config();

export const EMBEDDING_MODEL = process.env.EMBEDDING_MODEL || 'text-embedding-3-small';
export const CHAT_MODEL = process.env.CHAT_MODEL || 'gpt-4o-mini';

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function getEmbedding(text) {
  const out = await client.embeddings.create({
    model: EMBEDDING_MODEL,
    input: text
  });
  return out.data[0].embedding;
}

export async function chatComplete(system, user) {
  const resp = await client.chat.completions.create({
    model: CHAT_MODEL,
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: user }
    ]
  });
  return resp.choices[0].message.content;
}
