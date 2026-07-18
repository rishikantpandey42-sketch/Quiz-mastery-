import { useState, useEffect, FormEvent } from "react";
import { QuizState, Question, House } from "../types";
import { 
  Settings, Download, Upload, Trash2, RefreshCw, BarChart2, 
  Layers, Plus, Trash, Check, HelpCircle, FileText, Printer, ShieldAlert
} from "lucide-react";

interface AdminPanelProps {
  quizState: QuizState;
  questions: Question[];
  onUpdateState: (newState: QuizState) => void;
  onTriggerAction: (action: string, payload?: any) => void;
  onResetQuestions: () => void;
  onImportQuestions: (questions: any[], overwrite: boolean) => void;
}

export default function AdminPanel({
  quizState,
  questions,
  onUpdateState,
  onTriggerAction,
  onResetQuestions,
  onImportQuestions
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<"general" | "roster" | "questions" | "stats">("general");
  
  // Form States
  const [schoolName, setSchoolName] = useState(quizState.schoolName);
  const [quizName, setQuizName] = useState(quizState.quizName);
  const [theme, setTheme] = useState(quizState.theme);
  
  // Custom Events
  const [events, setEvents] = useState<{ id: string; name: string }[]>([
    { id: "evt-default", name: "Annual Inter House Quiz 2026" },
    { id: "evt-science", name: "Science Championship Quiz" },
    { id: "evt-math", name: "Mathematics Shootout 2026" },
    { id: "evt-ind", name: "Independence Day Quiz" }
  ]);
  const [newEventName, setNewEventName] = useState("");

  // Question Importer States
  const [importFormat, setImportFormat] = useState<"csv" | "json">("csv");
  const [importText, setImportText] = useState("");
  const [overwriteOnImport, setOverwriteOnImport] = useState(false);
  const [importStatus, setImportStatus] = useState<string | null>(null);

  // Sync form states with real-time quizState
  useEffect(() => {
    setSchoolName(quizState.schoolName);
    setQuizName(quizState.quizName);
    setTheme(quizState.theme);
  }, [quizState]);

  const handleSaveGeneralConfig = () => {
    onUpdateState({
      ...quizState,
      schoolName,
      quizName,
      theme
    });
    alert("Configuration saved successfully!");
  };

  const handleCreateEvent = (e: FormEvent) => {
    e.preventDefault();
    if (newEventName.trim()) {
      const newEvt = {
        id: `evt-${Date.now()}`,
        name: newEventName.trim()
      };
      setEvents([...events, newEvt]);
      setNewEventName("");
    }
  };

  const handleSwitchEvent = (eventId: string, eventName: string) => {
    onUpdateState({
      ...quizState,
      currentEventId: eventId,
      quizName: eventName
    });
    alert(`Switched active event to: ${eventName}`);
  };

  // CSV Parsing Engine
  const parseCSVQuestions = (text: string): Partial<Question>[] => {
    const lines = text.split("\n").map(l => l.trim()).filter(Boolean);
    if (lines.length <= 1) return [];

    // Header row validation
    const parsed: Partial<Question>[] = [];
    const headers = lines[0].toLowerCase().split(",").map(h => h.trim());

    // Expected headers: round, category, houseindex, questionnum, question, correctanswer, difficulty, explanation
    for (let i = 1; i < lines.length; i++) {
      const row = lines[i].split(",").map(cell => {
        // Strip leading/trailing double quotes if present
        let c = cell.trim();
        if (c.startsWith('"') && c.endsWith('"')) {
          c = c.substring(1, c.length - 1);
        }
        return c;
      });

      if (row.length < 6) continue; // Skip incomplete lines

      const item: any = {};
      headers.forEach((header, colIndex) => {
        const val = row[colIndex];
        if (!val) return;

        if (header.includes("round")) item.round = parseInt(val) || 1;
        else if (header.includes("category")) item.category = val === "9-12" ? "9-12" : "6-8";
        else if (header.includes("houseindex")) item.houseIndex = val === "null" || val === "" ? null : parseInt(val);
        else if (header.includes("questionnum")) item.questionNum = parseInt(val) || 1;
        else if (header.includes("question") && !header.includes("answer")) item.text = val;
        else if (header.includes("correctanswer") || header.includes("answer")) item.correctAnswer = val;
        else if (header.includes("difficulty")) item.difficulty = val;
        else if (header.includes("explanation")) item.explanation = val;
        else if (header.includes("image")) item.image = val;
      });

      if (item.text && item.correctAnswer) {
        parsed.push(item);
      }
    }
    return parsed;
  };

  const handleImportSubmit = () => {
    setImportStatus(null);
    if (!importText.trim()) {
      alert("Please paste question data before submitting.");
      return;
    }

    try {
      let parsedQuestions: any[] = [];
      if (importFormat === "json") {
        parsedQuestions = JSON.parse(importText);
        if (!Array.isArray(parsedQuestions)) {
          throw new Error("JSON structure must be an Array of questions.");
        }
      } else {
        parsedQuestions = parseCSVQuestions(importText);
      }

      if (parsedQuestions.length === 0) {
        alert("No valid questions parsed. Please check headers and formatting.");
        return;
      }

      // Send to server
      onImportQuestions(parsedQuestions, overwriteOnImport);
      setImportStatus(`Successfully parsed and loaded ${parsedQuestions.length} questions into the database!`);
      setImportText("");
    } catch (err: any) {
      alert(`Parsing failed: ${err.message}`);
    }
  };

  // Export Roster score stats to CSV file
  const handleExportCSV = () => {
    let csv = "House,Team Name,Captain Name,Roster,Total Score\n";
    quizState.houses.forEach((h) => {
      csv += `"${h.name}","${h.teamName}","${h.captainName}","${h.participants}",${h.score}\n`;
    });

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `tmps_quiz_arena_scores_${quizState.currentCategory}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Print Roster Report Sheet
  const handlePrintScoreSheet = () => {
    window.print();
  };

  // Calculation statistics
  const totalQuestions = questions.length;
  const categoryQuestions = questions.filter(q => q.category === quizState.currentCategory).length;
  const roundWiseCounts = [0, 0, 0, 0, 0];
  questions.filter(q => q.category === quizState.currentCategory).forEach(q => {
    if (q.round >= 1 && q.round <= 5) {
      roundWiseCounts[q.round - 1]++;
    }
  });

  return (
    <div className="p-6 bg-[#05060a] text-[#f8fafc] min-h-screen font-sans relative overflow-hidden">
      {/* Background Glows matching the Sophisticated Dark design */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-900/10 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-pink-900/10 rounded-full blur-[120px]"></div>
      </div>

      <div className="max-w-6xl mx-auto flex flex-col gap-6 relative z-10">
        
        {/* Admin Title Block */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-[#0f111a]/80 border border-white/5 p-4 rounded-[22px] gap-4 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-pink-500/10 text-pink-400 border border-pink-500/25">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-black uppercase tracking-tight text-white/90">Admin Dashboard</h1>
              <p className="text-xs text-white/40 font-mono font-bold">Configure Events, Roster Profiles & Question Imports</p>
            </div>
          </div>

          {/* Quick Category Swapper */}
          <div className="flex items-center gap-2 bg-black/30 p-1.5 rounded-xl border border-white/10">
            <span className="text-[10px] font-mono text-white/40 font-black uppercase px-2">
              Category:
            </span>
            <button
              onClick={() => onUpdateState({ ...quizState, currentCategory: "6-8" })}
              id="btn-set-cat-6-8"
              className={`px-3 py-1.5 rounded-lg text-xs font-bold font-mono cursor-pointer transition-all ${
                quizState.currentCategory === "6-8"
                  ? "bg-indigo-600 text-white shadow-lg shadow-indigo-500/20"
                  : "text-white/40 hover:text-white"
              }`}
            >
              Classes 6-8
            </button>
            <button
              onClick={() => onUpdateState({ ...quizState, currentCategory: "9-12" })}
              id="btn-set-cat-9-12"
              className={`px-3 py-1.5 rounded-lg text-xs font-bold font-mono cursor-pointer transition-all ${
                quizState.currentCategory === "9-12"
                  ? "bg-indigo-600 text-white shadow-lg shadow-indigo-500/20"
                  : "text-white/40 hover:text-white"
              }`}
            >
              Classes 9-12
            </button>
          </div>
        </div>

        {/* INNER TAB ROW */}
        <div className="flex border-b border-white/5 gap-2 overflow-x-auto pb-px">
          {[
            { id: "general", label: "General Settings" },
            { id: "roster", label: "Rosters & Houses" },
            { id: "questions", label: "Import Question Bank" },
            { id: "stats", label: "Reports & Analytics" }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              id={`btn-admin-tab-${tab.id}`}
              className={`px-4 py-2 text-sm font-extrabold cursor-pointer transition-all whitespace-nowrap outline-none border-b-2 ${
                activeTab === tab.id
                  ? "border-indigo-500 text-white font-black"
                  : "border-transparent text-white/40 hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB CONTENTS */}
        <div className="bg-[#0f111a]/60 border border-white/5 rounded-3xl p-6 backdrop-blur-md min-h-[400px]">
          
          {/* TAB 1: GENERAL CONFIGURATION */}
          {activeTab === "general" && (
            <div className="space-y-6 text-left">
              <div>
                <h3 className="text-lg font-black uppercase tracking-tight text-white/90">School & Brand Profile</h3>
                <p className="text-xs text-white/40 mt-0.5">Customize presentation headers displayed during events</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-mono text-white/40 font-bold uppercase mb-1">
                    School/College Name
                  </label>
                  <input
                    type="text"
                    value={schoolName}
                    onChange={(e) => setSchoolName(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-lg p-2.5 text-sm text-slate-200 outline-none focus:border-indigo-500/40"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-white/40 font-bold uppercase mb-1">
                    Quiz Banner / Name
                  </label>
                  <input
                    type="text"
                    value={quizName}
                    onChange={(e) => setQuizName(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-lg p-2.5 text-sm text-slate-200 outline-none focus:border-indigo-500/40"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-white/5 flex justify-between items-center">
                <button
                  onClick={handleSaveGeneralConfig}
                  id="btn-save-admin-config"
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold px-6 py-2.5 rounded-xl cursor-pointer transition-all shadow-lg text-sm shadow-indigo-500/10"
                >
                  SAVE CONFIGURATION
                </button>
              </div>

              {/* EVENT MANAGER SECTION */}
              <div className="pt-8 border-t border-white/5 space-y-4">
                <div>
                  <h3 className="text-lg font-black uppercase tracking-tight text-white/90">Quiz Event Manager</h3>
                  <p className="text-xs text-white/40 mt-0.5">Define separate custom event profiles</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                  {/* Create Event Form */}
                  <form onSubmit={handleCreateEvent} className="bg-black/30 p-4 rounded-2xl border border-white/5 space-y-3">
                    <label className="block text-[10px] font-mono text-white/40 font-bold uppercase">
                      Register New Quiz Event
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="e.g. Science Bowl 2026"
                        value={newEventName}
                        onChange={(e) => setNewEventName(e.target.value)}
                        className="w-full bg-black/40 border border-white/10 rounded-lg p-2.5 text-sm text-slate-200 outline-none focus:border-indigo-500/40"
                      />
                      <button
                        type="submit"
                        id="btn-create-event"
                        className="bg-indigo-600 hover:bg-indigo-500 text-xs font-mono font-black uppercase px-4 rounded-lg cursor-pointer transition-all text-white shadow-lg"
                      >
                        ADD
                      </button>
                    </div>
                  </form>

                  {/* Active Event switcher list */}
                  <div className="space-y-2">
                    <span className="block text-[10px] font-mono text-white/40 font-bold uppercase mb-2">
                      Available Events List
                    </span>
                    <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
                      {events.map((evt) => (
                        <div 
                          key={evt.id}
                          className="flex items-center justify-between p-3 rounded-xl bg-black/30 border border-white/5 hover:border-white/10 text-sm"
                        >
                          <span className="font-bold text-white/90">{evt.name}</span>
                          <button
                            onClick={() => handleSwitchEvent(evt.id, evt.name)}
                            id={`btn-switch-event-${evt.id}`}
                            className={`text-xs font-mono font-black px-2.5 py-1 rounded-md cursor-pointer transition-all ${
                              quizState.currentEventId === evt.id
                                ? "bg-emerald-600 text-white shadow-lg shadow-emerald-500/15"
                                : "bg-white/5 border border-white/10 text-white/80 hover:bg-white/10"
                            }`}
                          >
                            {quizState.currentEventId === evt.id ? "ACTIVE" : "ACTIVATE"}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ROSTERS AND HOUSE DETAILS */}
          {activeTab === "roster" && (
            <div className="space-y-6 text-left">
              <div>
                <h3 className="text-lg font-black uppercase tracking-tight text-white/90">House Rosters</h3>
                <p className="text-xs text-white/40 mt-0.5">Quick profiles summary of the four participating houses</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {quizState.houses.map((house) => (
                  <div key={house.id} className="p-4 bg-black/30 rounded-2xl border border-white/5 relative overflow-hidden flex justify-between items-center">
                    <div className="absolute left-0 top-0 bottom-0 w-1" style={{ backgroundColor: house.color }} />
                    <div className="pl-2">
                      <p className="text-sm font-extrabold flex items-center gap-2 text-white/90">
                        {house.name}
                        <span className="text-[10px] font-mono bg-white/5 border border-white/10 text-white/60 px-1.5 py-0.5 rounded uppercase font-bold">
                          {house.teamName}
                        </span>
                      </p>
                      <p className="text-xs text-white/40 mt-1">
                        <span className="font-semibold text-white/60">Captain:</span> {house.captainName}
                      </p>
                      <p className="text-xs text-white/40">
                        <span className="font-semibold text-white/60">Roster:</span> {house.participants}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-mono text-white/30 block uppercase font-bold">Total Score</span>
                      <span className="text-2xl font-black font-mono" style={{ color: house.color }}>{house.score}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: QUESTIONS SYSTEM IMPORTER */}
          {activeTab === "questions" && (
            <div className="space-y-6 text-left">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h3 className="text-lg font-black uppercase tracking-tight text-white/90">Question Bank Importer</h3>
                  <p className="text-xs text-white/40 mt-0.5">Upload, replace or reset the quiz questions pool</p>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={onResetQuestions}
                    id="btn-admin-reset-questions"
                    className="flex items-center gap-1.5 bg-white/5 border border-white/10 hover:border-indigo-500/30 text-white/80 text-xs font-mono font-bold px-3 py-2 rounded-xl cursor-pointer transition-all"
                  >
                    <RefreshCw className="w-4 h-4" /> RESET TO DEFAULT QUESTIONS
                  </button>
                </div>
              </div>

              {/* CSV/Excel Paste Box */}
              <div className="space-y-4">
                <div className="flex gap-4">
                  <button
                    onClick={() => setImportFormat("csv")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold border cursor-pointer transition-all ${
                      importFormat === "csv" ? "bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-500/10" : "bg-white/5 border-white/10 text-white/40"
                    }`}
                  >
                    CSV Format
                  </button>
                  <button
                    onClick={() => setImportFormat("json")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold border cursor-pointer transition-all ${
                      importFormat === "json" ? "bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-500/10" : "bg-white/5 border-white/10 text-white/40"
                    }`}
                  >
                    JSON Format
                  </button>
                </div>

                <div className="bg-[#0f111a]/40 p-4 rounded-2xl border border-white/5">
                  <span className="block text-xs font-mono font-bold text-white/40 uppercase tracking-widest mb-2">
                    {importFormat === "csv" 
                      ? "CSV Columns expected: Round,Category,HouseIndex,QuestionNum,Question,CorrectAnswer,Difficulty,Explanation"
                      : "JSON format expected: Array of { round, category, houseIndex, questionNum, text, correctAnswer, difficulty, explanation }"
                    }
                  </span>
                  
                  {importFormat === "csv" && (
                    <div className="text-[10px] font-mono text-white/40 bg-black/40 p-3 rounded-lg overflow-x-auto whitespace-pre leading-normal border border-white/5 mb-3">
                      Round,Category,HouseIndex,QuestionNum,Question,CorrectAnswer,Difficulty,Explanation{"\n"}
                      1,6-8,0,1,What is the chemical formula for water?,H2O,Easy,Water is composed of hydrogen and oxygen.{"\n"}
                      1,6-8,1,1,Which gas is essential for our lungs to breath?,Oxygen,Easy,Oxygen is taken by red blood cells.
                    </div>
                  )}

                  <textarea
                    rows={8}
                    value={importText}
                    onChange={(e) => setImportText(e.target.value)}
                    placeholder={importFormat === "csv" 
                      ? "Paste CSV rows starting with headers..."
                      : '[{"round": 1, "category": "6-8", "houseIndex": 0, "questionNum": 1, "text": "...", "correctAnswer": "..."}]'
                    }
                    className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-xs font-mono text-slate-200 outline-none focus:border-indigo-500/40"
                  />
                </div>

                {/* Import options */}
                <div className="flex flex-wrap items-center justify-between gap-4 bg-black/30 p-3 rounded-xl border border-white/5">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-mono text-white/60">
                    <input
                      type="checkbox"
                      checked={overwriteOnImport}
                      onChange={(e) => setOverwriteOnImport(e.target.checked)}
                      className="rounded border-white/10 bg-black text-indigo-600 outline-none"
                    />
                    OVERWRITE EXISTING QUESTIONS (ERASE ALL CURRENT ONES)
                  </label>

                  <button
                    onClick={handleImportSubmit}
                    id="btn-submit-question-import"
                    className="bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs px-5 py-2.5 rounded-xl cursor-pointer transition-all shadow-md uppercase shadow-indigo-500/10"
                  >
                    Parse & Import Questions
                  </button>
                </div>

                {importStatus && (
                  <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono text-xs">
                    {importStatus}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: STATISTICS AND FILE EXPORTS */}
          {activeTab === "stats" && (
            <div className="space-y-6 text-left">
              <div>
                <h3 className="text-lg font-black uppercase tracking-tight text-white/90">Reports & Final Audit Sheets</h3>
                <p className="text-xs text-white/40 mt-0.5">Generate final score reports, export sheets, or print ready PDFs</p>
              </div>

              {/* Metrics row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-black/30 p-4 rounded-2xl border border-white/5">
                  <span className="text-[10px] font-mono text-white/40 font-bold uppercase block">Category Questions Loaded</span>
                  <span className="text-3xl font-black font-mono text-white/90 block mt-1">{categoryQuestions}</span>
                </div>
                <div className="bg-black/30 p-4 rounded-2xl border border-white/5">
                  <span className="text-[10px] font-mono text-white/40 font-bold uppercase block">Total Loaded Bank</span>
                  <span className="text-3xl font-black font-mono text-white/90 block mt-1">{totalQuestions}</span>
                </div>
                <div className="bg-black/30 p-4 rounded-2xl border border-white/5">
                  <span className="text-[10px] font-mono text-white/40 font-bold uppercase block">Active School / College</span>
                  <span className="text-sm font-bold text-white/80 block mt-3 truncate">{schoolName}</span>
                </div>
              </div>

              {/* Print ready preview list */}
              <div id="print-score-sheet-view" className="bg-[#0f111a]/80 p-6 rounded-2xl border border-white/5 space-y-4">
                <div className="border-b border-white/5 pb-3 flex justify-between items-center">
                  <div className="text-left">
                    <h4 className="text-md font-bold text-white uppercase">{schoolName}</h4>
                    <p className="text-[10px] font-mono text-white/40 mt-0.5">OFFICIAL INTER-HOUSE SCORE SUMMARY SHEET</p>
                  </div>
                  <div className="bg-indigo-600/15 border border-indigo-500/30 text-indigo-400 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full uppercase">
                    Classes {quizState.currentCategory}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <thead>
                      <tr className="border-b border-white/5 text-white/40">
                        <th className="py-2.5">HOUSE NAME</th>
                        <th className="py-2.5">TEAM PRESET</th>
                        <th className="py-2.5">CAPTAIN NAME</th>
                        <th className="py-2.5 text-right">TOTAL POINTS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {quizState.houses.map((house) => (
                        <tr key={house.id} className="border-b border-white/5 text-white/80">
                          <td className="py-2.5 font-bold">{house.name}</td>
                          <td className="py-2.5 text-white/60">{house.teamName}</td>
                          <td className="py-2.5 text-white/60">{house.captainName}</td>
                          <td className="py-2.5 text-right font-black text-white" style={{ color: house.color }}>
                            {house.score}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <p className="text-[9px] font-mono text-white/30 pt-3 text-center border-t border-white/5">
                  GENERATED ON {new Date().toLocaleDateString()} via TMPS QUIZ ARENA EVENT CONTROLLER SYSTEM
                </p>
              </div>

              {/* Report Actions */}
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={handleExportCSV}
                  id="btn-export-csv"
                  className="flex items-center gap-1.5 bg-white/5 border border-white/10 hover:border-indigo-500/30 text-white/80 text-xs font-mono font-bold px-4 py-3 rounded-xl cursor-pointer transition-all"
                >
                  <Download className="w-4 h-4" /> DOWNLOAD CSV REPORT
                </button>
                <button
                  onClick={handlePrintScoreSheet}
                  id="btn-print-sheet"
                  className="flex items-center gap-1.5 bg-white/5 border border-white/10 hover:border-indigo-500/30 text-white/80 text-xs font-mono font-bold px-4 py-3 rounded-xl cursor-pointer transition-all"
                >
                  <Printer className="w-4 h-4" /> PRINT SCORE SHEET
                </button>
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
}
