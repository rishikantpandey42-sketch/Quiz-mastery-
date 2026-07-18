import { useEffect, useState } from "react";
import { QuizState, Question } from "./types";
import { playSound } from "./utils/audio";
import RoleSelector from "./components/RoleSelector";
import ProjectorDisplay from "./components/ProjectorDisplay";
import QuizMasterPanel from "./components/QuizMasterPanel";
import ScoreOperatorPanel from "./components/ScoreOperatorPanel";
import AdminPanel from "./components/AdminPanel";
import { LogOut, Wifi, WifiOff, RefreshCw } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export default function App() {
  const [activeRole, setActiveRole] = useState<"admin" | "quizmaster" | "scoreoperator" | "projector" | null>(null);
  const [quizState, setQuizState] = useState<QuizState | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [connectionStatus, setConnectionStatus] = useState<"connecting" | "connected" | "disconnected">("connecting");

  // Load questions based on current active category
  const loadQuestions = async (category: "6-8" | "9-12") => {
    try {
      const res = await fetch(`/api/questions?category=${category}`);
      const data = await res.json();
      if (data.questions) {
        setQuestions(data.questions);
      }
    } catch (err) {
      console.error("Failed to load questions", err);
    }
  };

  // Connect to SSE stream for sub-second real-time state synchronization
  useEffect(() => {
    setConnectionStatus("connecting");
    const eventSource = new EventSource("/api/state/live");

    eventSource.onopen = () => {
      setConnectionStatus("connected");
      console.log("Connected to Realtime SSE Quiz Stream.");
    };

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        
        // Handle custom real-time event broadcasts (like sound triggers)
        if (data.event === "play-sound" && data.sound) {
          playSound(data.sound);
          return;
        }

        // Handle general state updates
        if (data.state) {
          setQuizState(data.state);
          // Reload questions if category shifted
          loadQuestions(data.state.currentCategory);
        }
      } catch (err) {
        console.error("Error parsing real-time message stream", err);
      }
    };

    eventSource.onerror = (err) => {
      console.error("SSE connection lost. Retrying...", err);
      setConnectionStatus("disconnected");
    };

    return () => {
      eventSource.close();
    };
  }, []);

  // Keyboard Shortcuts for auditorium operations and quick role exits
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Global ESC key to exit current role back to the selection portal
      if (e.key === "Escape") {
        setActiveRole(null);
        return;
      }

      // Quiz Master controls shortcuts
      if (activeRole === "quizmaster" && quizState) {
        if (e.code === "Space") {
          e.preventDefault();
          // Toggle timer
          handleUpdateState({ ...quizState, timerRunning: !quizState.timerRunning });
        } else if (e.key === "c" || e.key === "C") {
          // Trigger correct click sound (actual calculation is safer by pressing UI buttons)
          const btn = document.getElementById("btn-mark-correct");
          btn?.click();
        } else if (e.key === "w" || e.key === "W") {
          const btn = document.getElementById("btn-mark-wrong");
          btn?.click();
        } else if (e.key === "p" || e.key === "P") {
          const btn = document.getElementById("btn-trigger-pass");
          btn?.click();
        } else if (e.key === "r" || e.key === "R") {
          const btn = document.getElementById("btn-reveal-answer");
          btn?.click();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeRole, quizState]);

  // API Call wrappers
  const handleUpdateState = async (newState: QuizState) => {
    try {
      const res = await fetch("/api/state/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newState),
      });
      const data = await res.json();
      if (data.state) {
        setQuizState(data.state);
      }
    } catch (err) {
      console.error("Failed to post state update", err);
    }
  };

  const handleTriggerAction = async (action: string, payload?: any) => {
    try {
      const res = await fetch("/api/state/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...payload }),
      });
      const data = await res.json();
      if (data.state) {
        setQuizState(data.state);
      }
    } catch (err) {
      console.error(`Failed to trigger action: ${action}`, err);
    }
  };

  const handleResetQuestions = async () => {
    if (confirm("Restore original question bank? This will clear any custom imported questions.")) {
      try {
        const res = await fetch("/api/questions/reset", { method: "POST" });
        const data = await res.json();
        if (data.success && quizState) {
          loadQuestions(quizState.currentCategory);
          alert("Default question bank restored successfully!");
        }
      } catch (err) {
        console.error("Failed to restore default questions", err);
      }
    }
  };

  const handleImportQuestions = async (newQuestions: any[], overwrite: boolean) => {
    try {
      const res = await fetch("/api/questions/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questions: newQuestions, overwrite }),
      });
      const data = await res.json();
      if (data.success && quizState) {
        loadQuestions(quizState.currentCategory);
        alert(`Successfully imported ${data.count} questions into the active pool!`);
      }
    } catch (err) {
      console.error("Failed to upload imported questions", err);
      alert("Failed to import questions. Check formatting or server console logs.");
    }
  };

  // Render Loader if state not arrived yet
  if (!quizState) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 font-sans">
        <RefreshCw className="w-10 h-10 text-blue-500 animate-spin mb-4" />
        <h2 className="text-xl font-bold tracking-tight">Booting TMPS Quiz Arena...</h2>
        <p className="text-xs text-slate-500 mt-1 font-mono">Synchronizing server and client registers</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white relative flex flex-col justify-between">
      
      {/* CONNECTION STATUS BADGE & PORTAL LAUNCHER QUICK-BAR */}
      {activeRole !== null && (
        <div className="absolute top-4 left-6 z-50 flex items-center gap-3 select-none pointer-events-auto">
          {/* Back Exit Button */}
          <button
            onClick={() => setActiveRole(null)}
            id="btn-exit-to-portal"
            className="flex items-center gap-1.5 bg-slate-900/80 border border-slate-800 hover:border-slate-700 hover:text-white px-3 py-1.5 rounded-lg text-xs font-mono font-bold text-slate-300 cursor-pointer backdrop-blur transition-all"
          >
            <LogOut className="w-3.5 h-3.5" /> EXIT PORTAL
          </button>

          {/* Connection status light */}
          <div className="flex items-center gap-1.5 bg-slate-900/80 border border-slate-800 px-3 py-1.5 rounded-lg text-xs font-mono font-semibold text-slate-400 backdrop-blur">
            {connectionStatus === "connected" ? (
              <>
                <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-[10px] uppercase font-bold text-emerald-400">REALTIME SYNC</span>
              </>
            ) : (
              <>
                <WifiOff className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
                <span className="text-[10px] uppercase font-bold text-rose-400 animate-pulse">OFFLINE RECONNECTING</span>
              </>
            )}
          </div>
        </div>
      )}

      {/* COMPONENT VIEWS ROUTER */}
      <div className="flex-1">
        <AnimatePresence mode="wait">
          {activeRole === null && (
            <motion.div
              key="selector"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <RoleSelector 
                onSelectRole={setActiveRole} 
                schoolName={quizState.schoolName}
                quizName={quizState.quizName}
              />
            </motion.div>
          )}

          {activeRole === "projector" && (
            <motion.div
              key="projector"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35 }}
            >
              <ProjectorDisplay 
                quizState={quizState} 
                questions={questions} 
              />
            </motion.div>
          )}

          {activeRole === "quizmaster" && (
            <motion.div
              key="quizmaster"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <QuizMasterPanel 
                quizState={quizState}
                questions={questions}
                onUpdateState={handleUpdateState}
                onTriggerAction={handleTriggerAction}
              />
            </motion.div>
          )}

          {activeRole === "scoreoperator" && (
            <motion.div
              key="scoreoperator"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <ScoreOperatorPanel 
                quizState={quizState}
                onUpdateState={handleUpdateState}
                onTriggerAction={handleTriggerAction}
              />
            </motion.div>
          )}

          {activeRole === "admin" && (
            <motion.div
              key="admin"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <AdminPanel 
                quizState={quizState}
                questions={questions}
                onUpdateState={handleUpdateState}
                onTriggerAction={handleTriggerAction}
                onResetQuestions={handleResetQuestions}
                onImportQuestions={handleImportQuestions}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
