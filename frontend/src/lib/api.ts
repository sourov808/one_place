// Thin wrappers around the backend endpoints.
import { ChatResponse, DecisionResponse } from "../types";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";

export const OFFLINE_MESSAGE =
  `Can't reach the server at ${API_URL}. Start the backend with ` +
  "`uv run uvicorn server:app` and try again.";

async function post<T>(path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(API_URL + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error(OFFLINE_MESSAGE); // network error: server down or wrong URL
  }
  if (!res.ok) throw new Error(`The server returned an error (${res.status}).`);
  return res.json();
}

export const sendMessage = (text: string) => post<ChatResponse>("/chat", { text });

export const decide = (id: string, approved: boolean) =>
  post<DecisionResponse>("/approve", { id, approved });

export const clearChat = () => post<{ ok: boolean }>("/reset");

export async function isServerUp(): Promise<boolean> {
  try {
    const res = await fetch(API_URL + "/health", { signal: AbortSignal.timeout(3000) });
    return res.ok;
  } catch {
    return false;
  }
}
