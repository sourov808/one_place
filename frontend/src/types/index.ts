import React from "react";

export interface Step {
  type: "routing" | "tool_call" | "tool_result" | "answer";
  to?: string;
  name?: string;
  tokens?: number;
}

export interface PendingApproval {
  id: string;
  action: string;
  verb: string;
  preview: Record<string, any>;
}

export interface ChatResponse {
  answer?: string;
  steps?: Step[];
  tokens?: {
    turn: number;
    session: number;
  };
  pending?: PendingApproval | null;
  error?: string;
}

export interface Message {
  id: string;
  role: "user" | "hub";
  text: string;
  isStreaming?: boolean;
  meta?: {
    specialist?: string;
    tokens?: number;
    duration?: number;
  };
  steps?: Step[];
}

export interface Specialist {
  id: string;
  name: string;
  status: string;
  state: "idle" | "active" | "needs-auth";
  icon: React.ComponentType<any>;
  lastAction?: string;
}

export interface ToastState {
  message: string;
  type: "success" | "info" | "error";
}
