"use client";

import React, { useState, useEffect, useRef } from "react";
import { Mail, Calendar, GitBranch } from "lucide-react";
import { Header } from "../components/Header";
import { Console } from "../components/Console";
import { SpecialistDock } from "../components/SpecialistDock";
import { TraceRail } from "../components/TraceRail";
import { TokenMeter } from "../components/TokenMeter";
import { ApprovalDeck } from "../components/ApprovalDeck";
import { ToastNotification } from "../components/ToastNotification";
import { Specialist, Message, Step, PendingApproval, ToastState, ChatResponse } from "../types";

export default function App() {
  // Config state
  const [isDemoMode, setIsDemoMode] = useState<boolean>(true);
  const [apiBase, setApiBase] = useState<string>("http://127.0.0.1:8000");
  const [isApiHealthy, setIsApiHealthy] = useState<boolean | null>(null);

  // Layout & UI elements
  const [inputValue, setInputValue] = useState<string>("");
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "hub",
      text: "Welcome to one_hub Desk. I am the central orchestrator, connected to Gmail, Calendar, and GitHub. How can I help you manage your workspace today?\n\n*Try typing commands like:* \n- `list my repos` \n- `stage an email to sam about release v1` \n- `book a release sync on calendar tomorrow at 3pm`"
    }
  ]);
  const [isWaitingResponse, setIsWaitingResponse] = useState<boolean>(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  // Metrics & Trace Rail
  const [tokens, setTokens] = useState({ turn: 0, session: 0 });
  const [currentSteps, setCurrentSteps] = useState<Step[]>([]);
  const [activeStepIndex, setActiveStepIndex] = useState<number>(-1);
  const [previousSteps, setPreviousSteps] = useState<Step[]>([]);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(false);

  // Specialists
  const [specialists, setSpecialists] = useState<Specialist[]>([
    { id: "github_specialist", name: "GitHub Specialist", status: "last: read 3 repos", state: "idle", icon: GitBranch },
    { id: "gmail_specialist", name: "Gmail Specialist", status: "last: list 5 unread", state: "idle", icon: Mail },
    { id: "calendar_specialist", name: "Calendar Specialist", status: "last: free slot check", state: "idle", icon: Calendar }
  ]);

  // Approval state
  const [pendingApproval, setPendingApproval] = useState<PendingApproval | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  // Refs for scrolling & modal focus
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const modalCloseButtonRef = useRef<HTMLButtonElement>(null);

  // Listen to prefers-reduced-motion
  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mediaQuery.matches);
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mediaQuery.addEventListener("change", handler);
    return () => mediaQuery.removeEventListener("change", handler);
  }, []);

  // Check API health on mount & periodically
  useEffect(() => {
    const checkHealth = async () => {
      try {
        const res = await fetch(`${apiBase}/health`, { signal: AbortSignal.timeout(3000) });
        if (res.ok) {
          setIsApiHealthy(true);
          setIsDemoMode(false); // Default to live API if healthy
          showToast("Successfully connected to FastAPI server.", "success");
        } else {
          setIsApiHealthy(false);
          setIsDemoMode(true);
        }
      } catch (err) {
        setIsApiHealthy(false);
        setIsDemoMode(true);
      }
    };
    checkHealth();
  }, [apiBase]);

  // Focus trap default when approval modal opens
  useEffect(() => {
    if (isModalOpen && modalCloseButtonRef.current) {
      setTimeout(() => {
        modalCloseButtonRef.current?.focus();
      }, 100);
    }
  }, [isModalOpen]);

  // Handle escape key on approval modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isModalOpen) {
        handleRejectApproval();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isModalOpen, pendingApproval]);

  // Auto-scroll chat to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, currentSteps]);

  // Toast helper
  const showToast = (message: string, type: "success" | "info" | "error" = "info") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  // Helper to trigger active specialist animations
  const triggerSpecialistState = (specialistId: string, state: "idle" | "active" | "needs-auth", lastAction?: string) => {
    setSpecialists((prev) =>
      prev.map((s) => {
        if (s.id === specialistId) {
          return {
            ...s,
            state,
            status: lastAction || s.status
          };
        }
        // If one is active, keep others idle (unless guarded)
        return s.state === "needs-auth" ? s : { ...s, state: "idle" as const };
      })
    );
  };

  // Switch between Demo and Live
  const handleToggleDemoMode = () => {
    if (isDemoMode && !isApiHealthy) {
      showToast("Cannot switch to Live. FastAPI server is not responding at " + apiBase, "error");
      return;
    }
    setIsDemoMode(!isDemoMode);
    showToast(!isDemoMode ? "Switched to Live API mode." : "Switched to local Demo Mode.", "info");
  };

  // Execute demo responses locally when backend is offline
  const runDemoFlow = async (queryText: string) => {
    setIsWaitingResponse(true);
    setCurrentSteps([]);

    const query = queryText.toLowerCase().trim();

    // 1. Route step simulation
    let targetSpecialist = "";
    let mockSteps: Step[] = [];
    let responseText = "";
    let stagedApproval: PendingApproval | null = null;

    if (query.includes("repo") || query.includes("git")) {
      targetSpecialist = "github_specialist";
      mockSteps = [
        { type: "routing", to: "github_specialist" },
        { type: "tool_call", name: "github_read_repos", tokens: 120 },
        { type: "tool_result", tokens: 80 },
        { type: "answer", tokens: 200 }
      ];
      responseText = "I've queried your GitHub accounts. Here is the list of active repositories found:\n\n| Repository | Primary Language | Visibility | Last Commit |\n|---|---|---|---|\n| `one_hub` | TypeScript | Private | 2 mins ago |\n| `agents-core` | Python | Public | 1 hour ago |\n| `experimental-rag` | Jupyter Notebook | Public | 3 days ago |\n\nAll connections are stable.";
    } else if (query.includes("email") || query.includes("gmail") || query.includes("mail")) {
      targetSpecialist = "gmail_specialist";
      mockSteps = [
        { type: "routing", to: "gmail_specialist" },
        { type: "tool_call", name: "gmail_verify_address", tokens: 85 },
        { type: "tool_result", tokens: 50 },
        { type: "tool_call", name: "gmail_stage_draft", tokens: 150 }
      ];
      responseText = "Guarded action staged: I've verified the contact address and created a draft email template. Awaiting your approval to proceed with the transaction.";
      stagedApproval = {
        id: "demo_email_123",
        action: "gmail_send",
        verb: "SEND EMAIL",
        preview: {
          recipient: "sam@example.com",
          to: "sam@example.com",
          subject: "Release Notes: one_hub v1.0",
          body: "Hi Sam,\n\nI have successfully separated one_hub into clean frontend and backend packages.\n\nThe frontend is using Next.js 15+ and Tailwind v4, and the backend is running FastAPI.\n\nBest,\nYour Assistant Agent"
        }
      };
    } else if (query.includes("calendar") || query.includes("book") || query.includes("slot") || query.includes("event")) {
      targetSpecialist = "calendar_specialist";
      mockSteps = [
        { type: "routing", to: "calendar_specialist" },
        { type: "tool_call", name: "calendar_check_conflict", tokens: 100 },
        { type: "tool_result", tokens: 60 },
        { type: "tool_call", name: "calendar_stage_event", tokens: 130 }
      ];
      responseText = "Guarded action staged: I've checked the slot availability (no conflicts) and staged the meeting invite. Please approve the sync request.";
      stagedApproval = {
        id: "demo_cal_123",
        action: "calendar_book",
        verb: "CREATE CALENDAR EVENT",
        preview: {
          summary: "one_hub Release Sync",
          title: "one_hub Release Sync",
          start: "Tomorrow, 3:00 PM",
          dateTime: "Tomorrow, 3:00 PM",
          end: "Tomorrow, 4:00 PM",
          location: "Google Meet Link"
        }
      };
    } else {
      targetSpecialist = "github_specialist";
      mockSteps = [
        { type: "routing", to: "github_specialist" },
        { type: "answer", tokens: 65 }
      ];
      responseText = "I've analyzed your query. To trigger email drafts or calendar sync simulations in Demo Mode, try words like 'email' or 'calendar' or 'book'.";
    }

    // Step-by-step trace rail rendering animation
    triggerSpecialistState(targetSpecialist, "active");
    
    for (let i = 0; i < mockSteps.length; i++) {
      await new Promise((res) => setTimeout(res, 550));
      setCurrentSteps(mockSteps.slice(0, i + 1));
      setActiveStepIndex(i);
      
      // Update token counts
      const stepCost = mockSteps[i].tokens || 0;
      setTokens((prev) => ({
        turn: prev.turn + stepCost,
        session: prev.session + stepCost
      }));
    }

    await new Promise((res) => setTimeout(res, 300));

    // Handle normal answer vs guarded actions
    if (stagedApproval) {
      triggerSpecialistState(targetSpecialist, "needs-auth", "staged action: draft");
      setPendingApproval(stagedApproval);
      setIsModalOpen(true);
    } else {
      triggerSpecialistState(targetSpecialist, "idle");
      setMessages((prev) => [
        ...prev,
        {
          id: String(Date.now()),
          role: "hub",
          text: responseText,
          meta: {
            specialist: targetSpecialist === "github_specialist" ? "GitHub" : targetSpecialist === "gmail_specialist" ? "Gmail" : "Calendar",
            tokens: mockSteps.reduce((acc, s) => acc + (s.tokens || 0), 0),
            duration: 1.8
          }
        }
      ]);
      setPreviousSteps(mockSteps);
      setCurrentSteps([]);
      setIsWaitingResponse(false);
    }
  };

  // Submit chat query
  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isWaitingResponse || pendingApproval) return;

    const userText = inputValue;
    setInputValue("");
    setMessages((prev) => [
      ...prev,
      { id: String(Date.now()), role: "user", text: userText }
    ]);
    setTokens((prev) => ({ ...prev, turn: 0 }));

    if (isDemoMode) {
      runDemoFlow(userText);
      return;
    }

    // Live API flow
    setIsWaitingResponse(true);
    setCurrentSteps([]);
    setActiveStepIndex(-1);

    try {
      const res = await fetch(`${apiBase}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: userText })
      });

      if (!res.ok) {
        throw new Error("HTTP error " + res.status);
      }

      const data: ChatResponse = await res.json();
      if (data.error) {
        throw new Error(data.error);
      }

      // Animate live trace steps
      if (data.steps && data.steps.length > 0) {
        for (let i = 0; i < data.steps.length; i++) {
          const step = data.steps[i];
          if (step.type === "routing" && step.to) {
            triggerSpecialistState(step.to, "active");
          }
          await new Promise((resolve) => setTimeout(resolve, 500));
          setCurrentSteps(data.steps.slice(0, i + 1));
          setActiveStepIndex(i);
        }
      }

      // Set tokens
      if (data.tokens) {
        setTokens({
          turn: data.tokens.turn,
          session: data.tokens.session
        });
      }

      // Set final specialist state
      let activeSpecId = "";
      if (data.steps) {
        const routeStep = data.steps.find((s) => s.type === "routing");
        if (routeStep && routeStep.to) {
          activeSpecId = routeStep.to;
        }
      }

      if (data.pending) {
        if (activeSpecId) {
          triggerSpecialistState(activeSpecId, "needs-auth", "staged action");
        }
        setPendingApproval(data.pending);
        setIsModalOpen(true);
      } else {
        if (activeSpecId) {
          triggerSpecialistState(activeSpecId, "idle");
        }
        setMessages((prev) => [
          ...prev,
          {
            id: String(Date.now()),
            role: "hub",
            text: data.answer || "No response received.",
            meta: {
              specialist: activeSpecId ? activeSpecId.replace("_specialist", "").toUpperCase() : undefined,
              tokens: data.tokens?.turn,
              duration: 2.2
            }
          }
        ]);
        if (data.steps) setPreviousSteps(data.steps);
        setCurrentSteps([]);
        setIsWaitingResponse(false);
      }
    } catch (err: any) {
      showToast(err?.message || "Failed to communicate with agent backend.", "error");
      setMessages((prev) => [
        ...prev,
        {
          id: String(Date.now()),
          role: "hub",
          text: "⚠️ **Error connecting to Live API.**\n\nFailed to establish connection. I've automatically engaged fallback controls. Click **Toggle Demo Mode** above to run simulations."
        }
      ]);
      setSpecialists((prev) => prev.map((s) => ({ ...s, state: "idle" })));
      setIsWaitingResponse(false);
    }
  };

  // Accept/Approve Guarded Action
  const handleApproveAction = async () => {
    if (!pendingApproval) return;
    setIsModalOpen(false);

    // Save active specialist name
    const activeSpec = specialists.find((s) => s.state === "needs-auth");

    if (isDemoMode) {
      await new Promise((res) => setTimeout(res, 800));
      setMessages((prev) => [
        ...prev,
        {
          id: String(Date.now()),
          role: "hub",
          text: `✅ **Action Executed Successfully** (Demo Mode)\n\nProcessed transaction: \`${pendingApproval.verb}\`.\n\n*   Reference ID: \`${pendingApproval.id}\`\n*   State: \`COMMITTED\``
        }
      ]);
      if (activeSpec) triggerSpecialistState(activeSpec.id, "idle", "idle");
      showToast("Guarded action approved.", "success");
      setPendingApproval(null);
      setCurrentSteps([]);
      setIsWaitingResponse(false);
      return;
    }

    // Live API Approval Flow
    try {
      showToast("Submitting authorization token...", "info");
      const res = await fetch(`${apiBase}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: pendingApproval.id,
          approved: true
        })
      });

      if (!res.ok) throw new Error("Approval submission failed");
      const data = await res.json();

      setMessages((prev) => [
        ...prev,
        {
          id: String(Date.now()),
          role: "hub",
          text: data.result || data.error || "Action approved and committed successfully."
        }
      ]);
      showToast("Action approved & database synced.", "success");
    } catch (err: any) {
      showToast("Error processing approval: " + err.message, "error");
    } finally {
      if (activeSpec) triggerSpecialistState(activeSpec.id, "idle", "idle");
      setPendingApproval(null);
      setCurrentSteps([]);
      setIsWaitingResponse(false);
    }
  };

  // Reject/Decline Guarded Action
  const handleRejectApproval = async () => {
    if (!pendingApproval) return;
    setIsModalOpen(false);

    const activeSpec = specialists.find((s) => s.state === "needs-auth");

    if (isDemoMode) {
      setMessages((prev) => [
        ...prev,
        {
          id: String(Date.now()),
          role: "hub",
          text: `❌ **Transaction Declined**\n\nThe staged operation \`${pendingApproval.verb}\` was canceled. No data was altered.`
        }
      ]);
      if (activeSpec) triggerSpecialistState(activeSpec.id, "idle");
      showToast("Declined.", "info");
      setPendingApproval(null);
      setCurrentSteps([]);
      setIsWaitingResponse(false);
      return;
    }

    // Live API Rejection Flow
    try {
      await fetch(`${apiBase}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: pendingApproval.id,
          approved: false
        })
      });
      setMessages((prev) => [
        ...prev,
        {
          id: String(Date.now()),
          role: "hub",
          text: "❌ **Action Declined.**\n\nStaged action was rejected. Operations rollback complete."
        }
      ]);
      showToast("Action rejected.", "info");
    } catch (err) {
      showToast("Failed to notify server of cancellation.", "error");
    } finally {
      if (activeSpec) triggerSpecialistState(activeSpec.id, "idle");
      setPendingApproval(null);
      setCurrentSteps([]);
      setIsWaitingResponse(false);
    }
  };

  // Reset chat memory
  const handleResetMemory = async () => {
    if (isWaitingResponse) return;
    if (confirm("Reset orchestrator memory? All active turn history will be purged.")) {
      setIsWaitingResponse(true);
      if (isDemoMode) {
        await new Promise((res) => setTimeout(res, 500));
        setMessages([
          {
            id: "welcome-reset",
            role: "hub",
            text: "Console reset complete (Demo Mode). Orchestrator local state is initialized."
          }
        ]);
        setTokens({ turn: 0, session: 0 });
        setCurrentSteps([]);
        setPreviousSteps([]);
        showToast("Local demo memory cleared.", "success");
        setIsWaitingResponse(false);
        return;
      }

      try {
        const res = await fetch(`${apiBase}/reset`, { method: "POST" });
        if (!res.ok) throw new Error("Server responded with code " + res.status);
        setMessages([
          {
            id: "welcome-reset-live",
            role: "hub",
            text: "Central memory cleared. All conversation history has been archived. How can I help you now?"
          }
        ]);
        setTokens({ turn: 0, session: 0 });
        setCurrentSteps([]);
        setPreviousSteps([]);
        showToast("Agent memory cleared.", "success");
      } catch (err) {
        showToast("Failed to clear agent memory.", "error");
      } finally {
        setIsWaitingResponse(false);
      }
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col z-10 overflow-hidden px-4 md:px-8 py-6 max-w-[1600px] mx-auto w-full">
      {/* Background ambient light */}
      <div className="ambient-glow" />

      {/* Top Header Rail */}
      <Header
        isDemoMode={isDemoMode}
        onToggleDemoMode={handleToggleDemoMode}
        apiBase={apiBase}
        onApiBaseChange={setApiBase}
        isWaitingResponse={isWaitingResponse}
      />

      {/* Main Grid Workspace */}
      <main className="relative z-10 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Side: Conversation Deck */}
        <Console
          messages={messages}
          inputValue={inputValue}
          onInputChange={setInputValue}
          onSubmit={handleChatSubmit}
          onResetMemory={handleResetMemory}
          isWaitingResponse={isWaitingResponse}
          messagesEndRef={messagesEndRef}
          pendingApproval={pendingApproval}
          currentSteps={currentSteps}
        />

        {/* Right Side: Instrument Panel */}
        <section className="lg:col-span-5 xl:col-span-4 flex flex-col gap-5 h-[calc(100vh-180px)] min-h-[500px]">
          {/* Panel 1: Specialist Dock */}
          <SpecialistDock specialists={specialists} prefersReducedMotion={prefersReducedMotion} />

          {/* Panel 2: Trace Rail */}
          <TraceRail
            currentSteps={currentSteps}
            activeStepIndex={activeStepIndex}
            previousSteps={previousSteps}
          />

          {/* Panel 3: Token Meter */}
          <TokenMeter turnTokens={tokens.turn} sessionTokens={tokens.session} />
        </section>
      </main>

      {/* --- APPROVAL DECK MODAL --- */}
      <ApprovalDeck
        pendingApproval={pendingApproval}
        isModalOpen={isModalOpen}
        onApprove={handleApproveAction}
        onReject={handleRejectApproval}
        modalCloseButtonRef={modalCloseButtonRef}
      />

      {/* --- TOAST NOTIFICATIONS --- */}
      <ToastNotification toast={toast} />
    </div>
  );
}
