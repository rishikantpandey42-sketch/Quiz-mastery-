import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { DEFAULT_QUESTIONS } from "./src/data/default_questions";
import { QuizState, Question } from "./src/types";

const PORT = 3000;
const STATE_FILE_PATH = path.join(process.cwd(), "quiz_state.json");
const QUESTIONS_FILE_PATH = path.join(process.cwd(), "quiz_questions.json");

// Define initial state
const getInitialHouses = () => [
  {
    id: "red",
    name: "Red House",
    teamName: "Red Titans",
    captainName: "Rahul Kumar",
    participants: "Ankit, Priyanshu, Sneha",
    color: "#EF4444",
    bgGradient: "from-red-950/50 to-red-900/20 border-red-500/30 text-red-100 shadow-red-500/10",
    score: 0
  },
  {
    id: "blue",
    name: "Blue House",
    teamName: "Blue Jets",
    captainName: "Arun Dev",
    participants: "Vikram, Rohit, Divya",
    color: "#3B82F6",
    bgGradient: "from-blue-950/50 to-blue-900/20 border-blue-500/30 text-blue-100 shadow-blue-500/10",
    score: 0
  },
  {
    id: "green",
    name: "Green House",
    teamName: "Green Knights",
    captainName: "Sumit Roy",
    participants: "Nikhil, Sweta, Kavya",
    color: "#10B981",
    bgGradient: "from-emerald-950/50 to-emerald-900/20 border-emerald-500/30 text-emerald-100 shadow-emerald-500/10",
    score: 0
  },
  {
    id: "yellow",
    name: "Yellow House",
    teamName: "Yellow Sparks",
    captainName: "Neha Sen",
    participants: "Ritika, Amit, Piyush",
    color: "#F59E0B",
    bgGradient: "from-amber-900/40 to-amber-950/20 border-amber-500/30 text-amber-100 shadow-amber-500/10",
    score: 0
  }
];

const getInitialState = (): QuizState => ({
  currentEventId: "evt-default",
  currentCategory: "6-8",
  currentRoundIndex: 0,
  currentQuestionIndex: 0,
  activeHouseIndex: 0,
  passingHouseIndex: null,
  passCount: 0,
  passHistory: [],
  questionState: "unread",
  revealAnswer: false,
  timerDuration: 30,
  timerSeconds: 30,
  timerRunning: false,
  rapidFireActiveHouseIndex: 0,
  rapidFireQuestionIndex: 0,
  rapidFireAttempt: 1,
  schoolName: "TMPS International School & College",
  schoolLogo: "",
  quizName: "TMPS Quiz Arena 2026",
  theme: "premium-dark",
  houses: getInitialHouses()
});

// State containers
let quizState: QuizState = getInitialState();
let quizQuestions: Question[] = [];

// Undo/Redo stacks (in-memory)
let undoStack: string[] = []; // stringified states to avoid deep mutation bugs
let redoStack: string[] = [];

// Active SSE client connections
let sseClients: any[] = [];

// Helper: Load questions from file or write default
function loadQuestions() {
  try {
    if (fs.existsSync(QUESTIONS_FILE_PATH)) {
      const data = fs.readFileSync(QUESTIONS_FILE_PATH, "utf8");
      quizQuestions = JSON.parse(data);
      console.log(`Loaded ${quizQuestions.length} questions from ${QUESTIONS_FILE_PATH}`);
    } else {
      quizQuestions = DEFAULT_QUESTIONS;
      fs.writeFileSync(QUESTIONS_FILE_PATH, JSON.stringify(DEFAULT_QUESTIONS, null, 2));
      console.log(`Initialized default questions in ${QUESTIONS_FILE_PATH}`);
    }
  } catch (error) {
    console.error("Error loading questions, falling back to defaults", error);
    quizQuestions = DEFAULT_QUESTIONS;
  }
}

// Helper: Load state from file or write default
function loadState() {
  try {
    if (fs.existsSync(STATE_FILE_PATH)) {
      const data = fs.readFileSync(STATE_FILE_PATH, "utf8");
      quizState = JSON.parse(data);
      console.log("Loaded existing quiz state from disk.");
    } else {
      quizState = getInitialState();
      fs.writeFileSync(STATE_FILE_PATH, JSON.stringify(quizState, null, 2));
      console.log("Initialized new quiz state on disk.");
    }
  } catch (error) {
    console.error("Error loading state, falling back to initial", error);
    quizState = getInitialState();
  }
}

// Helper: Save state to file and broadcast to all connected clients
function saveStateAndBroadcast(newState: QuizState, skipHistory = false) {
  const previousStateStr = JSON.stringify(quizState);
  
  if (!skipHistory) {
    // Check if state actually changed before pushing to undo
    if (previousStateStr !== JSON.stringify(newState)) {
      undoStack.push(previousStateStr);
      if (undoStack.length > 50) undoStack.shift(); // Cap at 50 states
      redoStack = []; // Reset redo on any new action
    }
  }

  quizState = newState;

  try {
    fs.writeFileSync(STATE_FILE_PATH, JSON.stringify(quizState, null, 2));
  } catch (error) {
    console.error("Failed to write state file", error);
  }

  // Broadcast to all active clients
  broadcastState();
}

function broadcastState() {
  const data = JSON.stringify({ state: quizState, undoAvailable: undoStack.length > 0, redoAvailable: redoStack.length > 0 });
  sseClients.forEach((client) => {
    client.res.write(`data: ${data}\n\n`);
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "50mb" }));

  // Load files
  loadQuestions();
  loadState();

  // ==================== API ENDPOINTS ====================

  // Get current state
  app.get("/api/state", (req, res) => {
    res.json({
      state: quizState,
      undoAvailable: undoStack.length > 0,
      redoAvailable: redoStack.length > 0
    });
  });

  // Server-Sent Events (SSE) for Real-time push updates
  app.get("/api/state/live", (req, res) => {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();

    // Send current state on connection
    const data = JSON.stringify({ state: quizState, undoAvailable: undoStack.length > 0, redoAvailable: redoStack.length > 0 });
    res.write(`data: ${data}\n\n`);

    const clientId = Date.now();
    const newClient = { id: clientId, res };
    sseClients.push(newClient);

    console.log(`SSE Client connected: ${clientId}. Total clients: ${sseClients.length}`);

    req.on("close", () => {
      sseClients = sseClients.filter((client) => client.id !== clientId);
      console.log(`SSE Client disconnected: ${clientId}. Total clients: ${sseClients.length}`);
    });
  });

  // Update state directly (called by controllers)
  app.post("/api/state/update", (req, res) => {
    const newState = req.body as QuizState;
    if (!newState) {
      res.status(400).json({ error: "Missing state body" });
      return;
    }
    saveStateAndBroadcast(newState);
    res.json({ success: true, state: quizState });
  });

  // Specific Actions: Undo / Redo / Reset
  app.post("/api/state/action", (req, res) => {
    const { action } = req.body;
    
    if (action === "undo") {
      if (undoStack.length > 0) {
        const prevStateStr = undoStack.pop()!;
        redoStack.push(JSON.stringify(quizState));
        const prevState = JSON.parse(prevStateStr) as QuizState;
        saveStateAndBroadcast(prevState, true);
        res.json({ success: true, state: quizState });
        return;
      }
      res.status(400).json({ error: "No undo history available" });
      return;
    }

    if (action === "redo") {
      if (redoStack.length > 0) {
        const nextStateStr = redoStack.pop()!;
        undoStack.push(JSON.stringify(quizState));
        const nextState = JSON.parse(nextStateStr) as QuizState;
        saveStateAndBroadcast(nextState, true);
        res.json({ success: true, state: quizState });
        return;
      }
      res.status(400).json({ error: "No redo history available" });
      return;
    }

    if (action === "reset") {
      undoStack = [];
      redoStack = [];
      const defaultState = getInitialState();
      // Keep configuration fields if present (custom school name, event id, etc.)
      defaultState.schoolName = quizState.schoolName;
      defaultState.schoolLogo = quizState.schoolLogo;
      defaultState.quizName = quizState.quizName;
      defaultState.currentEventId = quizState.currentEventId;
      defaultState.currentCategory = quizState.currentCategory;
      defaultState.houses = quizState.houses.map(h => ({ ...h, score: 0 }));
      
      saveStateAndBroadcast(defaultState, true);
      res.json({ success: true, state: quizState });
      return;
    }

    if (action === "hard-reset") {
      undoStack = [];
      redoStack = [];
      const defaultState = getInitialState();
      saveStateAndBroadcast(defaultState, true);
      res.json({ success: true, state: quizState });
      return;
    }

    // Trigger sounds over real-time stream
    if (action === "play-sound") {
      const { sound } = req.body;
      // Send custom sound event to all SSE clients
      sseClients.forEach((client) => {
        client.res.write(`data: ${JSON.stringify({ event: "play-sound", sound })}\n\n`);
      });
      res.json({ success: true });
      return;
    }

    res.status(400).json({ error: "Unknown action" });
  });

  // Get active questions for the current category
  app.get("/api/questions", (req, res) => {
    const category = req.query.category as string || quizState.currentCategory;
    const filtered = quizQuestions.filter((q) => q.category === category);
    res.json({ questions: filtered });
  });

  // Import questions
  app.post("/api/questions/import", (req, res) => {
    const { questions } = req.body as { questions: Question[] };
    if (!questions || !Array.isArray(questions)) {
      res.status(400).json({ error: "Invalid questions format" });
      return;
    }

    // Assign IDs to new questions if missing
    const prepared = questions.map((q, i) => {
      return {
        ...q,
        id: q.id || `custom-${Date.now()}-${i}`,
        round: Number(q.round) || 1,
        questionNum: Number(q.questionNum) || 1,
        houseIndex: q.houseIndex !== undefined && q.houseIndex !== null ? Number(q.houseIndex) : null,
        difficulty: q.difficulty || "Medium"
      };
    });

    // Overwrite or append based on request parameter
    const overwrite = req.body.overwrite === true;
    if (overwrite) {
      quizQuestions = prepared;
    } else {
      // Filter out duplicate IDs
      const existingIds = new Set(quizQuestions.map(q => q.id));
      const uniqueNew = prepared.filter(q => !existingIds.has(q.id));
      quizQuestions = [...quizQuestions, ...uniqueNew];
    }

    try {
      fs.writeFileSync(QUESTIONS_FILE_PATH, JSON.stringify(quizQuestions, null, 2));
      console.log(`Successfully imported ${prepared.length} questions. Total questions now: ${quizQuestions.length}`);
      res.json({ success: true, count: prepared.length, total: quizQuestions.length });
    } catch (error) {
      console.error("Failed to write questions file", error);
      res.status(500).json({ error: "Failed to save imported questions" });
    }
  });

  // Reset questions to default
  app.post("/api/questions/reset", (req, res) => {
    quizQuestions = DEFAULT_QUESTIONS;
    try {
      fs.writeFileSync(QUESTIONS_FILE_PATH, JSON.stringify(DEFAULT_QUESTIONS, null, 2));
      res.json({ success: true, total: quizQuestions.length });
    } catch (error) {
      res.status(500).json({ error: "Failed to reset questions" });
    }
  });

  // Vite middleware setup
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`TMPS Quiz Arena server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
