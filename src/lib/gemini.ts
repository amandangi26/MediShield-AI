import "server-only";
import { GoogleGenAI } from "@google/genai";

export const CHAT_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
// The PRD names text-embedding-004, which Google has retired. gemini-embedding-001
// is its replacement and is asked for the same 768 dimensions, so the schema is
// unchanged. Override with GEMINI_EMBEDDING_MODEL if needed — but never mix models
// within one database, because vectors from different models are not comparable.
export const EMBEDDING_MODEL = process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-001";
export const EMBEDDING_DIM = 768;

let client: GoogleGenAI | null = null;

function ai(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("Missing environment variable GEMINI_API_KEY.");
  if (!client) client = new GoogleGenAI({ apiKey });
  return client;
}

interface GenerateOptions {
  system: string;
  prompt: string;
  /** Ask for a JSON response (responseMimeType: application/json). */
  json?: boolean;
  temperature?: number;
}

interface MultimodalOptions {
  system: string;
  prompt: string;
  inlineData?: {
    mimeType: string;
    data: string; // base64
  };
  temperature?: number;
}

export async function generateText(opts: GenerateOptions): Promise<string> {
  const response = await ai().models.generateContent({
    model: CHAT_MODEL,
    contents: opts.prompt,
    config: {
      systemInstruction: opts.system,
      temperature: opts.temperature ?? 0.1,
      ...(opts.json ? { responseMimeType: "application/json" } : {}),
      // Skip "thinking" on 2.5 Flash so bedside safety checks return quickly.
      ...(CHAT_MODEL.includes("2.5-flash") ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
    },
  });
  const text = response.text;
  if (!text) throw new Error("Gemini returned an empty response.");
  return text;
}

export async function generateJson<T>(opts: Omit<GenerateOptions, "json">): Promise<T> {
  const raw = await generateText({ ...opts, json: true });
  const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/```$/, "");
  return JSON.parse(cleaned) as T;
}

export async function generateMultimodalJson<T>(opts: MultimodalOptions): Promise<T> {
  const parts: any[] = [];
  if (opts.inlineData) {
    parts.push({
      inlineData: {
        mimeType: opts.inlineData.mimeType,
        data: opts.inlineData.data,
      },
    });
  }
  parts.push(opts.prompt);

  const response = await ai().models.generateContent({
    model: CHAT_MODEL,
    contents: parts,
    config: {
      systemInstruction: opts.system,
      temperature: opts.temperature ?? 0.1,
      responseMimeType: "application/json",
      ...(CHAT_MODEL.includes("2.5-flash") ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
    },
  });
  const text = response.text;
  if (!text) throw new Error("Gemini returned an empty response.");
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/```$/, "");
  return JSON.parse(cleaned) as T;
}

/** 768-dim embedding. Use RETRIEVAL_DOCUMENT for stored records, RETRIEVAL_QUERY for questions. */
export async function embedText(
  text: string,
  taskType: "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY"
): Promise<number[]> {
  const response = await ai().models.embedContent({
    model: EMBEDDING_MODEL,
    contents: text,
    config: { outputDimensionality: EMBEDDING_DIM, taskType },
  });
  const values = response.embeddings?.[0]?.values;
  if (!values || values.length !== EMBEDDING_DIM) {
    throw new Error(
      `Embedding model ${EMBEDDING_MODEL} returned ${values?.length ?? 0} dimensions, expected ${EMBEDDING_DIM}.`
    );
  }
  return values;
}
