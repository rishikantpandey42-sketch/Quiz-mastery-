import { useState, useEffect, FormEvent } from "react";
import { Question, QuizState } from "../types";
import { 
  Play, Pause, RotateCcw, Check, X, ArrowRight, ArrowLeft, 
  RefreshCcw, Volume2, HelpCircle, Eye, EyeOff, Award, ChevronRight, SkipForward, Tv
} from "lucide-react";

interface QuizMasterPanelProps {
  quizState: QuizState;
  questions: Question[];
  onUpdateState: (newState: QuizState) => void;
  onTriggerAction: (action: string, payload?: any) => void;
}

export default function QuizMasterPanel({ 
  quizState, 
  questions, 
  onUpdateState, 
  onTriggerAction 
}: QuizMasterPanelProps) {
  const [timerPreset, setTimerPreset] = useState(30);
  const [customMinutes, setCustomMinutes] = useState("");
  const [customSeconds, setCustomSeconds] = useState("");

  const {
    currentCategory,
    currentRoundIndex,
    currentQuestionIndex,
    activeHouseIndex,
    passingHouseIndex,
    passCount,
    passHistory,
    questionState,
    revealAnswer,
    timerSeconds,
    timerRunning,
    houses
  } = quizState;

  const rounds = [
    { number: 1, name: "Science", desc: "Round 1: Science" },
    { number: 2, name: "Social Science", desc: "Round 2: Social Science" },
    { number: 3, name: "Current Affairs", desc: "Round 3: Current Affairs" },
    { number: 4, name: "Sports", desc: "Round 4: Sports" },
    { number: 5, name: "Rapid Fire", desc: "Round 5: Rapid Fire" }
  ];

  const isRapidFire = currentRoundIndex === 4;

  // Local state for selected rapid fire house (during round 5 selection)
  const currentRapidHouse = houses[quizState.rapidFireActiveHouseIndex];

  // Helper to retrieve current active question
  const getCurrentQuestion = (): Question | undefined => {
    return questions.find((q) => {
      if (q.category !== currentCategory || q.round !== currentRoundIndex + 1) return false;
      if (isRapidFire) {
        return q.houseIndex === quizState.rapidFireActiveHouseIndex && q.questionNum === quizState.rapidFireQuestionIndex + 1;
      } else {
        return q.houseIndex === activeHouseIndex && q.questionNum === (currentQuestionIndex + 1);
      }
    });
  };

  const currentQuestion = getCurrentQuestion();

  // Timer Ticking logic (Client-side driver, synchronized to server if running)
  useEffect(() => {
    let interval: any = null;
    if (timerRunning && timerSeconds > 0) {
      interval = setInterval(() => {
        const updatedState = { ...quizState, timerSeconds: timerSeconds - 1 };
        if (timerSeconds - 1 === 0) {
          updatedState.timerRunning = false;
        }
        onUpdateState(updatedState);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timerRunning, timerSeconds, quizState, onUpdateState]);

  // Timer actions
  const handleStartTimer = () => {
    onUpdateState({ ...quizState, timerRunning: true });
  };

  const handlePauseTimer = () => {
    onUpdateState({ ...quizState, timerRunning: false });
  };

  const handleResetTimer = () => {
    onUpdateState({ 
      ...quizState, 
      timerSeconds: timerPreset, 
      timerRunning: false 
    });
  };

  const handleApplyTimerPreset = (secs: number) => {
    setTimerPreset(secs);
    onUpdateState({ 
      ...quizState, 
      timerDuration: secs,
      timerSeconds: secs, 
      timerRunning: false 
    });
  };

  const handleApplyCustomTimer = (e: FormEvent) => {
    e.preventDefault();
    const minVal = parseInt(customMinutes) || 0;
    const secVal = parseInt(customSeconds) || 0;
    const totalSecs = minVal * 60 + secVal;
    if (totalSecs > 0) {
      setTimerPreset(totalSecs);
      onUpdateState({
        ...quizState,
        timerDuration: totalSecs,
        timerSeconds: totalSecs,
        timerRunning: false
      });
      setCustomMinutes("");
      setCustomSeconds("");
    }
  };

  // Normal Rounds Marking Logic
  const handleNormalCorrect = () => {
    if (questionState === "correct" || questionState === "closed") return;

    // Determine points to award based on passCount
    let pointsAwarded = 100;
    if (passingHouseIndex !== null) {
      if (passCount === 1) pointsAwarded = 50;
      else if (passCount >= 2) pointsAwarded = 25;
    }

    const winningHouseIndex = passingHouseIndex !== null ? passingHouseIndex : activeHouseIndex;
    
    // Update score of the successful house
    const updatedHouses = houses.map((house, idx) => {
      if (idx === winningHouseIndex) {
        return { ...house, score: house.score + pointsAwarded };
      }
      return house;
    });

    onUpdateState({
      ...quizState,
      houses: updatedHouses,
      questionState: "correct",
      timerRunning: false,
      revealAnswer: true
    });
  };

  const handleNormalWrongOrPass = () => {
    if (questionState === "wrong" || questionState === "closed") return;

    onUpdateState({
      ...quizState,
      questionState: "wrong",
      timerRunning: false
    });
  };

  // Normal Rounds PASS Logic
  const handleNormalPass = () => {
    // Determine the next house to pass to
    const currentAttemptingIndex = passingHouseIndex !== null ? passingHouseIndex : activeHouseIndex;
    
    // Add current to history
    const nextHistory = [...passHistory];
    if (!nextHistory.includes(currentAttemptingIndex)) {
      nextHistory.push(currentAttemptingIndex);
    }

    // Find next available house (excluding already attempted)
    let nextHouseIndex = (currentAttemptingIndex + 1) % 4;
    let iterations = 0;
    while (nextHistory.includes(nextHouseIndex) && iterations < 4) {
      nextHouseIndex = (nextHouseIndex + 1) % 4;
      iterations++;
    }

    // If every house has attempted, close the question
    if (nextHistory.length >= 4 || iterations >= 4) {
      onUpdateState({
        ...quizState,
        questionState: "closed",
        passingHouseIndex: null,
        timerRunning: false,
        revealAnswer: true
      });
    } else {
      onUpdateState({
        ...quizState,
        passingHouseIndex: nextHouseIndex,
        passCount: passCount + 1,
        passHistory: nextHistory,
        timerSeconds: timerPreset, // Reset timer for the pass
        timerRunning: true
      });
    }
  };

  // Rapid Fire Marking Logic
  const handleRapidCorrect = () => {
    if (quizState.questionState === "correct" || quizState.questionState === "closed") return;

    // Award points based on attempt index
    let points = 200;
    if (quizState.rapidFireAttempt === 2) points = 100;
    if (quizState.rapidFireAttempt === 3) points = 50;

    const updatedHouses = houses.map((house, index) => {
      if (index === quizState.rapidFireActiveHouseIndex) {
        return { ...house, score: house.score + points };
      }
      return house;
    });

    onUpdateState({
      ...quizState,
      houses: updatedHouses,
      questionState: "correct",
      timerRunning: false,
      revealAnswer: true
    });
  };

  const handleRapidWrong = () => {
    if (quizState.questionState === "wrong" || quizState.questionState === "closed") return;

    // Deduct points based on attempt index
    let penalty = 100;
    if (quizState.rapidFireAttempt === 2) penalty = 50;
    if (quizState.rapidFireAttempt === 3) penalty = 25;

    const updatedHouses = houses.map((house, index) => {
      if (index === quizState.rapidFireActiveHouseIndex) {
        return { ...house, score: Math.max(0, house.score - penalty) }; // Prevent negative score or support reduction
      }
      return house;
    });

    const currentAttempt = quizState.rapidFireAttempt;
    if (currentAttempt >= 3) {
      // Automatically close on 3rd attempt
      onUpdateState({
        ...quizState,
        houses: updatedHouses,
        questionState: "closed",
        timerRunning: false,
        revealAnswer: true
      });
    } else {
      // Move to next attempt
      onUpdateState({
        ...quizState,
        houses: updatedHouses,
        rapidFireAttempt: currentAttempt + 1,
        timerSeconds: timerPreset, // Reset timer for next attempt
        timerRunning: true
      });
    }
  };

  // Skip / Navigation
  const handleNextQuestion = () => {
    if (isRapidFire) {
      const nextIndex = quizState.rapidFireQuestionIndex + 1;
      if (nextIndex < 5) {
        onUpdateState({
          ...quizState,
          rapidFireQuestionIndex: nextIndex,
          rapidFireAttempt: 1,
          questionState: "unread",
          revealAnswer: false,
          timerSeconds: timerPreset,
          timerRunning: false
        });
      } else {
        // Current house has completed rapid fire! Open selection view to pick another house
        alert("This House has completed all 5 Rapid Fire questions! Please select the next House to proceed.");
      }
    } else {
      const nextIndex = currentQuestionIndex + 1;
      if (nextIndex < 2) {
        onUpdateState({
          ...quizState,
          currentQuestionIndex: nextIndex,
          passingHouseIndex: null,
          passCount: 0,
          passHistory: [],
          questionState: "unread",
          revealAnswer: false,
          timerSeconds: timerPreset,
          timerRunning: false
        });
      } else {
        // Move to next house
        const nextHouseIndex = (activeHouseIndex + 1) % 4;
        if (nextHouseIndex === 0) {
          alert("All houses have completed their questions for this round. Click 'End Round' to transition.");
        } else {
          onUpdateState({
            ...quizState,
            activeHouseIndex: nextHouseIndex,
            currentQuestionIndex: 0,
            passingHouseIndex: null,
            passCount: 0,
            passHistory: [],
            questionState: "unread",
            revealAnswer: false,
            timerSeconds: timerPreset,
            timerRunning: false
          });
        }
      }
    }
  };

  const handlePrevQuestion = () => {
    if (isRapidFire) {
      const prevIndex = quizState.rapidFireQuestionIndex - 1;
      if (prevIndex >= 0) {
        onUpdateState({
          ...quizState,
          rapidFireQuestionIndex: prevIndex,
          rapidFireAttempt: 1,
          questionState: "unread",
          revealAnswer: false,
          timerSeconds: timerPreset,
          timerRunning: false
        });
      }
    } else {
      const prevIndex = currentQuestionIndex - 1;
      if (prevIndex >= 0) {
        onUpdateState({
          ...quizState,
          currentQuestionIndex: prevIndex,
          passingHouseIndex: null,
          passCount: 0,
          passHistory: [],
          questionState: "unread",
          revealAnswer: false,
          timerSeconds: timerPreset,
          timerRunning: false
        });
      } else {
        const prevHouseIndex = activeHouseIndex - 1;
        if (prevHouseIndex >= 0) {
          onUpdateState({
            ...quizState,
            activeHouseIndex: prevHouseIndex,
            currentQuestionIndex: 1,
            passingHouseIndex: null,
            passCount: 0,
            passHistory: [],
            questionState: "unread",
            revealAnswer: false,
            timerSeconds: timerPreset,
            timerRunning: false
          });
        }
      }
    }
  };

  const handleCloseQuestion = () => {
    onUpdateState({
      ...quizState,
      questionState: "closed",
      timerRunning: false,
      revealAnswer: true
    });
  };

  // Round Management
  const handleEndRound = () => {
    const nextRoundIdx = currentRoundIndex + 1;
    if (nextRoundIdx < 5) {
      onTriggerAction("play-sound", { sound: "round-complete" });
      onUpdateState({
        ...quizState,
        currentRoundIndex: nextRoundIdx,
        currentQuestionIndex: 0,
        activeHouseIndex: 0,
        passingHouseIndex: null,
        passCount: 0,
        passHistory: [],
        questionState: "unread",
        revealAnswer: false,
        timerSeconds: timerPreset,
        timerRunning: false
      });
    } else {
      alert("This is already the final round!");
    }
  };

  const handleFinishQuiz = () => {
    onTriggerAction("play-sound", { sound: "winner" });
    onUpdateState({
      ...quizState,
      questionState: "closed",
      timerRunning: false,
      revealAnswer: true,
      rapidFireQuestionIndex: 4,
      rapidFireAttempt: 3 // Forces complete state triggers on Projector
    });
  };

  // Select House for Rapid Fire
  const handleSelectRapidHouse = (houseIdx: number) => {
    onUpdateState({
      ...quizState,
      rapidFireActiveHouseIndex: houseIdx,
      rapidFireQuestionIndex: 0,
      rapidFireAttempt: 1,
      questionState: "unread",
      revealAnswer: false,
      timerSeconds: timerPreset,
      timerRunning: false
    });
  };

  return (
    <div className="p-6 bg-[#05060a] text-[#f8fafc] min-h-screen font-sans relative overflow-hidden">
      {/* Background Glows matching the Sophisticated Dark design */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-900/15 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-900/10 rounded-full blur-[120px]"></div>
      </div>

      <div className="max-w-7xl mx-auto flex flex-col gap-6 relative z-10">
        
        {/* TOP STATUS AND ROLES BAR */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-[#0f111a]/80 border border-white/5 p-4 rounded-[22px] gap-4 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/25">
              <Tv className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-black uppercase tracking-tight text-white/90">Quiz Master Console</h1>
              <p className="text-xs text-white/40 font-mono font-bold">Real-time Presenter and Host Controller</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onTriggerAction("undo")}
              id="btn-undo"
              title="Undo Action"
              className="flex items-center gap-1.5 bg-white/5 border border-white/10 hover:border-indigo-500/30 px-3 py-1.5 rounded-lg text-xs font-mono font-bold hover:text-white cursor-pointer transition-all"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> UNDO
            </button>
            <button
              onClick={() => onTriggerAction("redo")}
              id="btn-redo"
              title="Redo Action"
              className="flex items-center gap-1.5 bg-white/5 border border-white/10 hover:border-indigo-500/30 px-3 py-1.5 rounded-lg text-xs font-mono font-bold hover:text-white cursor-pointer transition-all"
            >
              REDO <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* MAIN CONTROLLER GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          
          {/* LEFT 4 COLUMNS: THE TIMER CONTROL HUB */}
          <div className="lg:col-span-4 bg-[#0f111a]/60 border border-white/5 rounded-3xl p-6 flex flex-col justify-between gap-6 backdrop-blur-md">
            <div>
              <h3 className="text-xs font-mono font-black uppercase text-indigo-400 tracking-widest mb-4">
                Countdown Clock Hub
              </h3>

              {/* Huge Timer Readout */}
              <div className="bg-black/30 border border-white/5 rounded-2xl p-6 text-center shadow-inner relative overflow-hidden">
                <span className={`text-6xl font-black font-mono tracking-tighter leading-none ${
                  timerSeconds <= 5 ? "text-rose-500 animate-pulse" : "text-white"
                }`}>
                  {timerSeconds}s
                </span>
                <span className="block text-[10px] font-mono text-white/40 font-extrabold uppercase mt-1 tracking-widest">
                  {timerRunning ? "Timer Ticking" : "Timer Paused"}
                </span>
              </div>

              {/* Timer Button Controls */}
              <div className="grid grid-cols-2 gap-3 mt-4">
                {timerRunning ? (
                  <button
                    onClick={handlePauseTimer}
                    id="btn-pause-timer"
                    className="flex items-center justify-center gap-2 bg-amber-600 hover:bg-amber-500 text-white font-extrabold py-3 rounded-xl cursor-pointer transition-all shadow-lg shadow-amber-900/10"
                  >
                    <Pause className="w-4 h-4" /> PAUSE
                  </button>
                ) : (
                  <button
                    onClick={handleStartTimer}
                    id="btn-start-timer"
                    className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold py-3 rounded-xl cursor-pointer transition-all shadow-lg shadow-indigo-900/10"
                  >
                    <Play className="w-4 h-4" /> START
                  </button>
                )}

                <button
                  onClick={handleResetTimer}
                  id="btn-reset-timer"
                  className="flex items-center justify-center gap-2 bg-white/5 border border-white/10 hover:border-indigo-500/30 hover:text-white font-extrabold py-3 rounded-xl cursor-pointer transition-all"
                >
                  <RotateCcw className="w-4 h-4" /> RESET
                </button>
              </div>

              {/* Timer Preset Selectors */}
              <div className="mt-6">
                <span className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider block mb-3">
                  Timer Duration Presets
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {[30, 45, 60].map((preset) => (
                    <button
                      key={preset}
                      onClick={() => handleApplyTimerPreset(preset)}
                      id={`btn-preset-timer-${preset}`}
                      className={`py-2 rounded-lg font-mono font-bold text-xs cursor-pointer border transition-all ${
                        timerPreset === preset
                          ? "bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-500/20"
                          : "bg-white/5 border-white/10 hover:border-indigo-500/30 text-white/80"
                      }`}
                    >
                      {preset} Secs
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Custom Timer Input */}
            <form onSubmit={handleApplyCustomTimer} className="border-t border-white/5 pt-6">
              <span className="text-xs font-mono font-bold text-white/40 uppercase tracking-widest block mb-3">
                Configure Custom Timer
              </span>
              <div className="flex gap-2">
                <input
                  type="number"
                  placeholder="Min"
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-sm font-mono text-center outline-none text-white focus:border-indigo-500/40"
                />
                <input
                  type="number"
                  placeholder="Sec"
                  value={customSeconds}
                  onChange={(e) => setCustomSeconds(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-sm font-mono text-center outline-none text-white focus:border-indigo-500/40"
                />
                <button
                  type="submit"
                  id="btn-apply-custom-timer"
                  className="bg-white/5 hover:bg-white/10 text-xs font-mono font-black uppercase px-4 py-2 rounded-lg cursor-pointer transition-all border border-white/10 hover:border-indigo-500/30 text-white/80"
                >
                  Set
                </button>
              </div>
            </form>
          </div>

          {/* CENTER 8 COLUMNS: MAIN QUESTION HUB & ACTION CONTROL CENTER */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            
            {/* ROUND SELECTOR AND POSSESSION BAR */}
            <div className="bg-[#0f111a]/80 border border-white/5 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 backdrop-blur-md">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-white/40 uppercase font-black tracking-widest">Round:</span>
                <span className="text-xs font-black text-white/90 bg-white/5 border border-white/10 px-3 py-1.5 rounded-lg uppercase font-mono">
                  {rounds[currentRoundIndex]?.name}
                </span>
              </div>

              {!isRapidFire ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-white/40 uppercase font-black tracking-widest">Possession:</span>
                  <span className="text-xs font-black text-white/90 bg-white/5 border border-white/10 px-3 py-1.5 rounded-lg uppercase font-mono flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: houses[activeHouseIndex].color }} />
                    {passingHouseIndex !== null 
                      ? `${houses[passingHouseIndex].name} (PASSED)` 
                      : `${houses[activeHouseIndex].name} (DIRECT)`
                    }
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-white/40 uppercase font-black tracking-widest">Rapid House:</span>
                  <span className="text-xs font-black text-white/90 bg-white/5 border border-white/10 px-3 py-1.5 rounded-lg uppercase font-mono">
                    {currentRapidHouse.name}
                  </span>
                </div>
              )}
            </div>

            {/* DIRECT RAPID FIRE HOUSE SELECTOR (ROUND 5 ONLY) */}
            {isRapidFire && (
              <div className="bg-[#0f111a]/40 border border-white/5 p-4 rounded-2xl">
                <span className="text-xs font-mono font-bold text-white/40 uppercase tracking-widest block mb-3 text-left">
                  Activate Rapid Fire for House:
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {houses.map((house, idx) => (
                    <button
                      key={house.id}
                      onClick={() => handleSelectRapidHouse(idx)}
                      id={`btn-select-rapid-house-${house.id}`}
                      className={`p-3 rounded-xl border text-xs font-bold transition-all cursor-pointer text-left flex items-center justify-between ${
                        quizState.rapidFireActiveHouseIndex === idx
                          ? "bg-indigo-600/10 border-indigo-500/50 text-white shadow-lg"
                          : "bg-black/40 border-white/5 text-white/60 hover:border-white/10"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: house.color }} />
                        {house.name}
                      </span>
                      {quizState.rapidFireActiveHouseIndex === idx && (
                        <span className="w-2 h-2 rounded-full bg-indigo-400 animate-ping" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* THE PRESENTATION QUESTION MONITOR CARD (Shows full detail to Quiz Master) */}
            <div className="bg-[#0f111a]/60 border border-white/5 rounded-3xl p-6 backdrop-blur flex-1 flex flex-col justify-between gap-6">
              <div>
                <div className="flex justify-between items-center mb-4">
                  <span className="text-xs font-mono font-black uppercase text-indigo-400 tracking-widest">
                    Presenter Screen Monitor
                  </span>
                  <span className="text-xs font-mono font-bold text-white/30 uppercase">
                    ID: {currentQuestion?.id || "N/A"}
                  </span>
                </div>

                {currentQuestion ? (
                  <div className="space-y-4">
                    {/* The actual question */}
                    <div className="bg-black/30 border border-white/5 p-5 rounded-2xl text-left">
                      <p className="text-[10px] font-mono text-white/40 font-bold uppercase tracking-widest mb-1.5">Question text</p>
                      <h4 className="text-lg md:text-xl font-bold text-white/90 leading-relaxed">
                        {currentQuestion.text}
                      </h4>
                    </div>

                    {/* Answer and Explanation detail */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="bg-black/30 border border-white/5 p-4 rounded-xl text-left">
                        <p className="text-[10px] font-mono text-emerald-400 font-bold uppercase tracking-widest mb-1">Correct Answer</p>
                        <p className="text-lg font-black text-white">{currentQuestion.correctAnswer}</p>
                      </div>

                      <div className="bg-black/30 border border-white/5 p-4 rounded-xl text-left">
                        <p className="text-[10px] font-mono text-amber-400 font-bold uppercase tracking-widest mb-1">Difficulty & Round</p>
                        <p className="text-sm font-bold text-white/80">
                          {currentQuestion.difficulty} • Round {currentQuestion.round} ({rounds[currentRoundIndex]?.name})
                        </p>
                      </div>
                    </div>

                    {currentQuestion.explanation && (
                      <div className="bg-black/30 border border-white/5 p-4 rounded-xl text-left">
                        <p className="text-[10px] font-mono text-indigo-400 font-bold uppercase tracking-widest mb-1">Host Explanation</p>
                        <p className="text-xs text-white/60 leading-relaxed font-light">{currentQuestion.explanation}</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-white/30 text-center py-10 font-mono text-sm border border-dashed border-white/10 rounded-2xl bg-white/5">
                    <HelpCircle className="w-10 h-10 mx-auto mb-2 text-white/20 animate-pulse" />
                    NO ACTIVE QUESTION PRE-LOADED FOR THIS SECTION.<br/>
                    <span className="text-[11px] text-white/30 mt-1 block font-light">
                      Check Admin Panel to verify and import questions.
                    </span>
                  </div>
                )}
              </div>

              {/* ACTION COMMAND CENTER BUTTONS */}
              <div className="border-t border-white/5 pt-6">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  
                  {/* CORRECT ACTION BUTTON */}
                  <button
                    onClick={isRapidFire ? handleRapidCorrect : handleNormalCorrect}
                    id="btn-mark-correct"
                    disabled={!currentQuestion || questionState === "correct"}
                    className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-20 disabled:hover:bg-emerald-600 text-white font-black py-4 px-6 rounded-2xl cursor-pointer disabled:cursor-not-allowed transition-all shadow-lg shadow-emerald-950/20"
                  >
                    <Check className="w-5 h-5" /> CORRECT
                  </button>

                  {/* WRONG ACTION BUTTON */}
                  <button
                    onClick={isRapidFire ? handleRapidWrong : handleNormalWrongOrPass}
                    id="btn-mark-wrong"
                    disabled={!currentQuestion || questionState === "wrong" || questionState === "closed"}
                    className="flex items-center justify-center gap-2 bg-rose-600 hover:bg-rose-500 disabled:opacity-20 disabled:hover:bg-rose-600 text-white font-black py-4 px-6 rounded-2xl cursor-pointer disabled:cursor-not-allowed transition-all shadow-lg shadow-rose-950/20"
                  >
                    <X className="w-5 h-5" /> WRONG
                  </button>

                  {/* PASS ACTION BUTTON (Normal rounds only) */}
                  {!isRapidFire ? (
                    <button
                      onClick={handleNormalPass}
                      id="btn-trigger-pass"
                      disabled={!currentQuestion || questionState === "closed"}
                      className="flex items-center justify-center gap-2 bg-amber-600 hover:bg-amber-500 disabled:opacity-20 disabled:hover:bg-amber-600 text-white font-black py-4 px-6 rounded-2xl cursor-pointer disabled:cursor-not-allowed transition-all shadow-lg shadow-amber-950/20"
                    >
                      <SkipForward className="w-5 h-5" /> PASS QUESTION
                    </button>
                  ) : (
                    <button
                      onClick={handleCloseQuestion}
                      id="btn-trigger-close-question"
                      disabled={!currentQuestion || questionState === "closed"}
                      className="flex items-center justify-center gap-2 bg-white/5 border border-white/10 hover:border-indigo-500/30 text-white font-black py-4 px-6 rounded-2xl cursor-pointer disabled:cursor-not-allowed transition-all"
                    >
                      <X className="w-5 h-5" /> CLOSE QUESTION
                    </button>
                  )}

                  {/* REVEAL ANSWER TOGGLE */}
                  <button
                    onClick={() => onUpdateState({ ...quizState, revealAnswer: !revealAnswer })}
                    id="btn-reveal-answer"
                    disabled={!currentQuestion}
                    className={`flex items-center justify-center gap-2 font-black py-4 px-6 rounded-2xl cursor-pointer disabled:cursor-not-allowed transition-all border ${
                      revealAnswer 
                        ? "bg-indigo-950 border-indigo-500/50 text-indigo-300 shadow-lg shadow-indigo-500/10" 
                        : "bg-white/5 border-white/10 hover:border-indigo-500/30 text-white/80"
                    }`}
                  >
                    {revealAnswer ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    {revealAnswer ? "HIDE ANSWER" : "REVEAL ANSWER"}
                  </button>
                </div>

                {/* Question Navigation Controls */}
                <div className="flex justify-between items-center mt-6 border-t border-white/5 pt-4">
                  <div className="flex gap-2">
                    <button
                      onClick={handlePrevQuestion}
                      id="btn-prev-question"
                      className="flex items-center gap-1.5 bg-white/5 border border-white/10 hover:border-indigo-500/30 px-4 py-2.5 rounded-xl text-xs font-mono font-bold hover:text-white cursor-pointer transition-all"
                    >
                      <ArrowLeft className="w-4 h-4" /> PREV QUESTION
                    </button>
                    <button
                      onClick={handleNextQuestion}
                      id="btn-next-question"
                      className="flex items-center gap-1.5 bg-white/5 border border-white/10 hover:border-indigo-500/30 px-4 py-2.5 rounded-xl text-xs font-mono font-bold hover:text-white cursor-pointer transition-all"
                    >
                      NEXT QUESTION <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Round advancement */}
                  {currentRoundIndex < 4 ? (
                    <button
                      onClick={handleEndRound}
                      id="btn-end-round"
                      className="flex items-center gap-2 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white font-extrabold px-5 py-2.5 rounded-xl cursor-pointer shadow-lg shadow-indigo-500/20 text-xs uppercase"
                    >
                      End Round & Advance <ChevronRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      onClick={handleFinishQuiz}
                      id="btn-finish-quiz"
                      className="flex items-center gap-2 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-white font-extrabold px-6 py-3 rounded-xl cursor-pointer shadow-lg shadow-amber-500/20 text-xs uppercase animate-pulse"
                    >
                      <Award className="w-4 h-4" /> Finish Quiz & Reveal Winner
                    </button>
                  )}
                </div>
              </div>

            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
