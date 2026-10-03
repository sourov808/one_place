// Shapes returned by the FastAPI backend (see backend/server.py).

export interface Step {
  type: "tool_call" | "tool_result";
  name: string;
}

export interface Pending {
  id: string;
  action: string; // "SEND EMAIL" | "CREATE CALENDAR EVENT"
  verb: string;
  preview: Record<string, string>;
}

export interface ChatResponse {
  answer?: string;
  steps?: Step[];
  tokens?: { turn: number; session: number };
  pending?: Pending | null;
  error?: string;
}

export interface DecisionResponse {
  result?: string;
  error?: string;
}

// One entry in the conversation shown on screen.
export type Item =
  | { kind: "user"; id: string; text: string }
  | { kind: "reply"; id: string; text: string; tools: string[]; tokens?: number }
  | { kind: "error"; id: string; text: string }
  | {
      kind: "approval";
      id: string;
      pending: Pending;
      status: "waiting" | "working" | "approved" | "declined" | "failed";
      result?: string;
    };
