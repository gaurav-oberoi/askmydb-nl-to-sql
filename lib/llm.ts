// Talks to any OpenAI-compatible chat endpoint, defaulting to a local Ollama
// instance so the app runs offline with no API key. Also owns the NL→SQL prompt
// and the cleanup of the model's reply.

const BASE_URL = process.env.OPENAI_BASE_URL ?? "http://localhost:11434/v1";
const MODEL = process.env.OPENAI_MODEL ?? "llama3.2";
const API_KEY = process.env.OPENAI_API_KEY ?? "";

const SYSTEM_PROMPT = `You translate natural-language questions into a single SQLite SELECT query.
Rules:
- Output ONLY the SQL query. No explanation, no markdown fences.
- Use only the tables and columns given in the schema.
- The query must be read-only (SELECT or WITH ... SELECT). Never write data.
- Prefer explicit JOINs and add reasonable LIMITs for "top"/"list" questions.`;

export function buildPrompt(schema: string, question: string): string {
  return `Database schema:\n${schema}\n\nQuestion: ${question}\n\nSQL:`;
}

// stripFences removes ```sql ... ``` wrappers and a leading "sql" label some
// models add even when asked not to.
export function stripFences(text: string): string {
  let out = text.trim();
  const fence = out.match(/^```(?:sql)?\s*([\s\S]*?)\s*```$/i);
  if (fence) out = fence[1].trim();
  out = out.replace(/^sql\s*/i, "").trim();
  return out;
}

export async function generateSQL(schema: string, question: string): Promise<string> {
  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(API_KEY ? { Authorization: `Bearer ${API_KEY}` } : {}),
    },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: buildPrompt(schema, question) },
      ],
    }),
  });

  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`model endpoint ${res.status}: ${detail.slice(0, 200)}`);
  }

  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error("model returned no content");
  return stripFences(content);
}
