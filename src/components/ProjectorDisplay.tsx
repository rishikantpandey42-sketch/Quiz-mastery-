import { useEffect, useState, useRef } from "react";
import { Question, QuizState } from "../types";
import { playSound } from "../utils/audio";
import { Award, Timer, Volume2, Maximize, Minimize, CheckCircle, XCircle, ArrowRight } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import confetti from "canvas-confetti";

interface ProjectorDisplayProps {
  quizState: QuizState;
  questions: Question[];
  onPlaySound?: (sound: string) => void;
}

export default function ProjectorDisplay({ quizState, questions }: ProjectorDisplayProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const prevQuestionStateRef = useRef(quizState.questionState);
  const prevPassingHouseRef = useRef(quizState.passingHouseIndex);
  const timerAudioIntervalRef = useRef<any>(null);

  const {
    currentCategory,
    currentRoundIndex,
    currentQuestionIndex,
    activeHouseIndex,
    passingHouseIndex,
    questionState,
    revealAnswer,
    timerSeconds,
    timerRunning,
    houses,
    schoolName,
    schoolLogo,
    quizName
  } = quizState;

  // Round metadata
  const rounds = [
    { name: "Round 1: Science", desc: "Scientific principles & discovery" },
    { name: "Round 2: Social Science", desc: "History, Geography & Civics" },
    { name: "Round 3: Current Affairs", desc: "Latest global developments & news" },
    { name: "Round 4: Sports", desc: "Global sports and athletic legends" },
    { name: "Round 5: Rapid Fire", desc: "Speed and precision shootout" }
  ];

  const currentRound = rounds[currentRoundIndex] || { name: `Round ${currentRoundIndex + 1}`, desc: "Quiz Section" };

  // Get active question
  const currentQuestion = questions.find((q) => {
    if (q.category !== currentCategory || q.round !== currentRoundIndex + 1) return false;
    
    if (currentRoundIndex === 4) {
      // Rapid fire: matching house and house question index
      return q.houseIndex === quizState.rapidFireActiveHouseIndex && q.questionNum === quizState.rapidFireQuestionIndex + 1;
    } else {
      // Normal rounds: matching active house index and question index
      return q.houseIndex === activeHouseIndex && q.questionNum === (currentQuestionIndex < 2 ? currentQuestionIndex + 1 : 1);
    }
  });

  // Toggle Fullscreen Mode
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch((err) => {
        console.error(`Error attempting to enable full-screen: ${err.message}`);
      });
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    return () => document.removeEventListener("fullscreenchange", handleFsChange);
  }, []);

  // Trigger audio effects and confetti based on real-time state changes
  useEffect(() => {
    // 1. Correct Answer triggers Confetti + Upward major chime
    if (questionState === "correct" && prevQuestionStateRef.current !== "correct") {
      playSound("correct");
      // Launch multiple confetti bursts!
      confetti({
        particleCount: 150,
        spread: 80,
        origin: { y: 0.6 }
      });
      setTimeout(() => {
        confetti({
          particleCount: 100,
          spread: 100,
          origin: { x: 0.3, y: 0.5 }
        });
        confetti({
          particleCount: 100,
          spread: 100,
          origin: { x: 0.7, y: 0.5 }
        });
      }, 300);
    }

    // 2. Wrong Answer triggers buzzer
    if (questionState === "wrong" && prevQuestionStateRef.current !== "wrong") {
      playSound("wrong");
    }

    // 3. Passing to another house triggers pass sweep
    if (passingHouseIndex !== null && passingHouseIndex !== prevPassingHouseRef.current) {
      playSound("pass");
    }

    prevQuestionStateRef.current = questionState;
    prevPassingHouseRef.current = passingHouseIndex;
  }, [questionState, passingHouseIndex]);

  // Handle timer sounds (tick and timeout)
  useEffect(() => {
    if (timerRunning && timerSeconds > 0) {
      // Ticking timer
      if (timerSeconds <= 5) {
        // High-intensity ticks
        playSound("tick");
      }
    } else if (timerRunning && timerSeconds === 0) {
      playSound("timeout");
    }
  }, [timerSeconds, timerRunning]);

  // Calculate houses ranks
  const sortedHouses = [...houses]
    .map((h, originalIndex) => ({ ...h, originalIndex }))
    .sort((a, b) => b.score - a.score);

  const getRankEmoji = (rankIndex: number) => {
    if (rankIndex === 0) return "🏆 1st";
    if (rankIndex === 1) return "🥈 2nd";
    if (rankIndex === 2) return "🥉 3rd";
    return "🎗️ 4th";
  };

  // Determine active house to show on screen
  const activeAttemptingHouse = passingHouseIndex !== null ? houses[passingHouseIndex] : houses[activeHouseIndex];
  const isRapidFire = currentRoundIndex === 4;
  const currentRapidHouse = houses[quizState.rapidFireActiveHouseIndex];

  // Winner Celebration Screen (Shown if quiz status is completely closed / ended)
  const isQuizCompleted = currentRoundIndex === 4 && quizState.questionState === "closed" && quizState.rapidFireQuestionIndex === 4 && quizState.rapidFireAttempt === 3;

  return (
    <div className="min-h-screen bg-[#05060a] text-[#f8fafc] flex flex-col justify-between p-6 relative overflow-hidden font-sans select-none">
      {/* Background Glows matching the Sophisticated Dark design */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-900/15 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-900/10 rounded-full blur-[120px]"></div>
        {/* Dynamic active house accent glow overlay */}
        <div 
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full blur-[160px] opacity-[0.12] transition-all duration-700" 
          style={{
            backgroundColor: isQuizCompleted ? "#D97706" : activeAttemptingHouse?.color || "#3B82F6"
          }}
        />
      </div>

      {/* HEADER SECTION */}
      <header className="h-20 flex items-center justify-between px-6 md:px-10 border-b border-white/5 bg-black/20 backdrop-blur-md z-10 rounded-2xl mb-6">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center font-bold text-xl shadow-lg shadow-indigo-500/20 border border-white/10 overflow-hidden">
            {schoolLogo ? (
              <img src={schoolLogo} alt="School Logo" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
            ) : "T"}
          </div>
          <div className="flex flex-col text-left">
            <h1 className="text-sm md:text-lg font-bold tracking-tight text-white/90 uppercase flex items-center gap-2">
              {quizName || "TMPS QUIZ ARENA"} <span className="text-indigo-400 font-medium">Classes {currentCategory}</span>
            </h1>
            <p className="text-[10px] text-white/40 uppercase tracking-[0.2em] font-mono font-bold leading-none mt-1">
              {schoolName || "TMPS INTERNATIONAL SCHOOL & COLLEGE"}
            </p>
          </div>
        </div>

        {/* Action Controls (Fullscreen toggle, sound diagnostic) */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => playSound("correct")}
            id="btn-sound-test"
            title="Test Audio System"
            className="p-2.5 rounded-lg bg-white/5 border border-white/10 text-white/40 hover:text-white hover:border-indigo-500/30 cursor-pointer backdrop-blur transition-all"
          >
            <Volume2 className="w-4 h-4" />
          </button>
          <button
            onClick={toggleFullscreen}
            id="btn-fullscreen-toggle"
            title="Toggle Fullscreen"
            className="p-2.5 rounded-lg bg-white/5 border border-white/10 text-white/40 hover:text-white hover:border-indigo-500/30 cursor-pointer backdrop-blur transition-all"
          >
            {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* WINNER SCREEN VIEW */}
      {isQuizCompleted ? (
        <div className="flex-1 flex flex-col items-center justify-center z-10 py-10 px-4">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 100 }}
            className="text-center mb-10"
          >
            <Award className="w-24 h-24 text-amber-500 mx-auto mb-4 animate-bounce" />
            <h1 className="text-4xl md:text-6xl font-black bg-gradient-to-r from-amber-400 via-yellow-200 to-amber-500 bg-clip-text text-transparent uppercase tracking-wider">
              CONGRATULATIONS WINNERS!
            </h1>
            <p className="text-white/40 font-mono mt-2 text-sm uppercase tracking-widest font-bold">
              TMPS Inter-House Championship Complete
            </p>
          </motion.div>

          {/* Final Standings Bento Grid */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 w-full max-w-6xl">
            {sortedHouses.map((house, idx) => (
              <motion.div
                key={house.id}
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: idx * 0.15 }}
                className={`p-6 rounded-3xl bg-[#0f111a]/80 border backdrop-blur-xl relative flex flex-col justify-between overflow-hidden shadow-2xl ${
                  idx === 0 
                    ? "border-amber-400/40 shadow-amber-500/10 scale-105 md:-translate-y-4" 
                    : idx === 1 
                    ? "border-white/10 shadow-white/5" 
                    : idx === 2 
                    ? "border-amber-700/30 shadow-amber-800/5" 
                    : "border-white/5 bg-[#0f111a]/40"
                }`}
              >
                {/* Ranking Tag */}
                <div className="absolute top-4 right-4 text-xs font-mono font-black uppercase px-2.5 py-1 rounded-full bg-black/60 border border-white/5 text-white/80">
                  {getRankEmoji(idx)}
                </div>

                <div className="mt-4 text-center">
                  <div 
                    className="w-14 h-14 rounded-full mx-auto mb-4 border-2 shadow-inner"
                    style={{ backgroundColor: house.color, borderColor: "rgba(255,255,255,0.2)" }}
                  />
                  <h3 className="text-2xl font-black tracking-tight text-white/90">{house.name}</h3>
                  <p className="text-white/40 font-medium text-xs mt-0.5">{house.teamName}</p>
                  
                  <div className="mt-3 text-xs bg-black/30 py-2 rounded-lg border border-white/5">
                    <p className="text-white/40 font-bold uppercase tracking-wider font-mono">Captain</p>
                    <p className="text-white/80 mt-0.5 font-bold">{house.captainName}</p>
                  </div>
                </div>

                <div className="mt-6 border-t border-white/5 pt-4 text-center">
                  <p className="text-white/40 font-mono text-xs uppercase font-bold">Total Points</p>
                  <p className="text-4xl md:text-5xl font-black font-mono text-white mt-1">
                    {house.score}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      ) : (
        /* MAIN INTERACTIVE DISPLAY VIEW */
        <main className="flex-1 grid grid-cols-1 lg:grid-cols-4 gap-6 z-10 my-6 items-stretch">
          
          {/* LEFT 3 COLUMNS: MAIN QUESTION & FOCUS ZONE */}
          <section className="lg:col-span-3 flex flex-col justify-between">
            {/* ROUND DESCRIPTION */}
            <div className="bg-[#0f111a]/40 border border-white/5 rounded-2xl p-4 flex justify-between items-center mb-4 backdrop-blur-md">
              <div className="flex flex-col text-left">
                <span className="text-xs font-mono font-black text-indigo-400 uppercase tracking-widest">
                  Active Section
                </span>
                <span className="text-xl font-extrabold tracking-tight text-white mt-0.5">
                  {currentRound.name}
                </span>
              </div>
              <p className="text-xs text-white/40 font-medium italic hidden sm:block max-w-sm text-right leading-relaxed">
                {currentRound.desc}
              </p>
            </div>

            {/* THE QUESTION DISPLAY BOARD (GLOWING FRAME & CARD) */}
            <div className="flex-1 relative p-[1px] bg-gradient-to-br from-white/10 via-transparent to-white/5 rounded-3xl mb-4 shadow-2xl flex flex-col">
              <div className="flex-1 bg-[#0f111a]/85 backdrop-blur-xl rounded-[22px] p-6 md:p-10 flex flex-col justify-between border border-white/5">
                
                {/* Question Header Status */}
                <div className="flex justify-between items-start">
                  <div className="flex flex-col text-left">
                    <span className="text-[10px] font-mono text-white/40 font-bold uppercase tracking-widest">
                      Question Identifier
                    </span>
                    <span className="text-xs font-bold text-white/80 mt-1.5 bg-white/5 border border-white/10 px-3 py-1 rounded-lg">
                      {isRapidFire 
                        ? `RAPID FIRE #${quizState.rapidFireQuestionIndex + 1} (${currentRapidHouse.name})` 
                        : `QUESTION ${currentQuestionIndex + 1} of 2`
                      }
                    </span>
                  </div>

                  {/* Turn / Possession Glowing Status Card */}
                  <div className="flex flex-col text-right">
                    <span className="text-[10px] font-mono text-white/40 font-bold uppercase tracking-widest">
                      Current Possession
                    </span>
                    <div 
                      className="flex items-center gap-2 mt-1.5 px-3 py-1 rounded-lg border"
                      style={{
                        borderColor: `${activeAttemptingHouse?.color || "#3B82F6"}40`,
                        backgroundColor: `${activeAttemptingHouse?.color || "#3B82F6"}10`,
                        boxShadow: `0 0 10px ${(activeAttemptingHouse?.color || "#3B82F6")}15`
                      }}
                    >
                      <span 
                        className="w-2 h-2 rounded-full animate-pulse" 
                        style={{ backgroundColor: activeAttemptingHouse?.color || "#3B82F6" }} 
                      />
                      <span className="text-[11px] font-mono font-bold text-white tracking-wider uppercase">
                        {isRapidFire 
                          ? `${currentRapidHouse.name} (ATTEMPT ${quizState.rapidFireAttempt})` 
                          : passingHouseIndex !== null 
                          ? `${houses[passingHouseIndex].name} (PASSED)` 
                          : `${houses[activeHouseIndex].name} (DIRECT)`
                        }
                      </span>
                    </div>
                  </div>
                </div>

                {/* Central Question Text (Huge display typography) */}
                <div className="my-8 flex-1 flex flex-col justify-center items-center text-center">
                  {currentQuestion ? (
                    <div className="max-w-4xl w-full">
                      {/* Media attachments */}
                      {currentQuestion.image && (
                        <div className="mb-6 max-h-[220px] rounded-2xl overflow-hidden border border-white/5 shadow-xl inline-block max-w-full bg-black/20 p-2">
                          <img 
                            src={currentQuestion.image} 
                            alt="Question Visual" 
                            referrerPolicy="no-referrer"
                            className="max-h-[200px] object-contain mx-auto rounded-lg" 
                          />
                        </div>
                      )}
                      
                      <motion.h2 
                        key={currentQuestion.id}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.4 }}
                        className="text-2xl md:text-4xl font-light leading-snug text-white/90"
                      >
                        {currentQuestion.text}
                      </motion.h2>

                      {/* Question State Overlays (Correct / Wrong) */}
                      <AnimatePresence>
                        {questionState === "correct" && (
                          <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="mt-6 inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 px-5 py-2 rounded-full text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.2)]"
                          >
                            <CheckCircle className="w-5 h-5 animate-bounce" />
                            <span className="font-mono font-black uppercase text-xs tracking-widest">Correct Answer</span>
                          </motion.div>
                        )}
                        {questionState === "wrong" && (
                          <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="mt-6 inline-flex items-center gap-2 bg-rose-500/10 border border-rose-500/30 px-5 py-2 rounded-full text-rose-400 shadow-[0_0_15px_rgba(239,68,68,0.2)]"
                          >
                            <XCircle className="w-5 h-5 animate-pulse" />
                            <span className="font-mono font-black uppercase text-xs tracking-widest">Incorrect Attempt</span>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  ) : (
                    <div className="text-white/30">
                      <p className="text-lg font-mono font-bold tracking-widest">WAITING FOR QUIZ MASTER...</p>
                      <p className="text-xs mt-1 font-light">Ready to present the next question.</p>
                    </div>
                  )}
                </div>

                {/* ANSWER AND DIFFICULTY FOOTER */}
                <div className="border-t border-white/5 pt-6 flex flex-col sm:flex-row justify-between items-center gap-4">
                  {/* Difficulty */}
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-white/40 font-bold uppercase tracking-wider">Difficulty:</span>
                    <span className={`px-2.5 py-0.5 rounded text-[10px] font-mono uppercase font-black tracking-widest ${
                      currentQuestion?.difficulty === "Easy" 
                        ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400" 
                        : currentQuestion?.difficulty === "Hard"
                        ? "bg-rose-500/10 border border-rose-500/20 text-rose-400"
                        : "bg-amber-500/10 border border-amber-500/20 text-amber-400"
                    }`}>
                      {currentQuestion?.difficulty || "Medium"}
                    </span>
                  </div>

                  {/* Giant Reveal Card for Answer */}
                  <div className="w-full sm:w-auto flex justify-end">
                    <AnimatePresence mode="wait">
                      {revealAnswer && currentQuestion ? (
                        <motion.div
                          key="reveal"
                          initial={{ opacity: 0, y: 10, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0 }}
                          className="bg-[#0f111a]/95 border border-indigo-500/35 p-4 rounded-2xl w-full sm:min-w-[320px] text-left backdrop-blur shadow-xl shadow-indigo-500/5"
                        >
                          <p className="text-[10px] font-mono text-indigo-400 uppercase font-black tracking-widest">Correct Answer</p>
                          <p className="text-lg md:text-xl font-black text-white/95 mt-1">{currentQuestion.correctAnswer}</p>
                          {currentQuestion.explanation && (
                            <p className="text-xs text-white/60 mt-1.5 leading-relaxed border-t border-white/5 pt-1.5 font-light">{currentQuestion.explanation}</p>
                          )}
                        </motion.div>
                      ) : (
                        <div className="h-10 text-white/30 font-mono text-[10px] flex items-center justify-center border border-dashed border-white/10 rounded-xl px-6 bg-white/5 font-bold tracking-wider">
                          ANSWER HIDDEN
                        </div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* RIGHT COLUMN: TIMER & LIVE LEADERBOARD / STATUS */}
          <section className="flex flex-col justify-between gap-6">
            
            {/* COUNTDOWN TIMER CARD */}
            <div className="bg-[#0f111a]/80 border border-white/5 rounded-3xl p-6 backdrop-blur-md relative flex flex-col items-center justify-center text-center overflow-hidden shadow-xl">
              {/* Spinning decorative ring */}
              {timerRunning && (
                <div className="absolute inset-0 rounded-3xl border border-dashed border-indigo-500/10 animate-[spin_40s_linear_infinite] pointer-events-none" />
              )}
              
              <Timer className="w-5 h-5 text-indigo-400 mb-2" />
              <span className="text-[10px] font-mono tracking-widest font-black text-white/40 uppercase">
                Time Remaining
              </span>

              {/* Glowing countdown text */}
              <span 
                className={`text-6xl font-black font-mono tracking-tighter my-2 block select-none tabular-nums leading-none ${
                  timerSeconds <= 5 
                    ? "text-rose-500 drop-shadow-[0_0_15px_rgba(239,68,68,0.4)] animate-pulse" 
                    : "text-white"
                }`}
              >
                {timerSeconds}s
              </span>

              {/* Progress bar */}
              <div className="w-full bg-white/10 rounded-full h-1 mt-2 overflow-hidden">
                <div 
                  className={`h-full rounded-full transition-all duration-1000 ${
                    timerSeconds <= 5 ? "bg-rose-500" : "bg-gradient-to-r from-indigo-500 to-purple-500"
                  }`}
                  style={{ width: `${(timerSeconds / (quizState.timerDuration || 30)) * 100}%` }}
                />
              </div>
            </div>

            {/* HOUSE RANKS & SCORE CARD */}
            <div className="flex-1 bg-[#0f111a]/40 border border-white/5 rounded-3xl p-6 backdrop-blur-md flex flex-col justify-between shadow-xl">
              <div>
                <h3 className="text-[10px] font-mono font-black uppercase text-indigo-400 tracking-widest mb-4 text-left">
                  House Standings
                </h3>
                
                <div className="space-y-3">
                  {sortedHouses.map((house, idx) => {
                    const isTurn = isRapidFire 
                      ? house.id === currentRapidHouse.id
                      : house.originalIndex === activeHouseIndex || house.originalIndex === passingHouseIndex;

                    return (
                      <div 
                        key={house.id}
                        className={`flex items-center justify-between p-3 rounded-2xl border transition-all duration-300 ${
                          isTurn 
                            ? "bg-white/5 border-white/10 scale-[1.02] shadow-lg shadow-black/40" 
                            : "bg-transparent border-transparent"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          {/* Color Badge */}
                          <div 
                            className="w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs border border-white/10"
                            style={{ backgroundColor: house.color }}
                          >
                            <span className="text-white drop-shadow-md">{idx + 1}</span>
                          </div>
                          
                          <div className="flex flex-col text-left">
                            <span className="text-sm font-extrabold text-white/95 flex items-center gap-1.5">
                              {house.name}
                              {isTurn && (
                                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-ping" />
                              )}
                            </span>
                            <span className="text-[10px] font-mono text-white/40 uppercase font-bold">
                              {house.captainName}
                            </span>
                          </div>
                        </div>

                        {/* score */}
                        <div className="text-right">
                          <span className="text-xl font-black font-mono text-white/90">
                            {house.score}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Mini Status Tag */}
              <div className="border-t border-white/5 pt-4 mt-4 text-left">
                <div className="flex justify-between items-center text-[9px] font-mono text-white/30 font-bold uppercase tracking-wider">
                  <span>QUIZ ARENA STREAM</span>
                  <span className="text-indigo-400 animate-pulse">● LIVE</span>
                </div>
              </div>
            </div>
          </section>

        </main>
      )}

      {/* FOOTER ROW FOR ACTIVE HOUSE DETAILS */}
      {!isQuizCompleted && (
        <footer className="grid grid-cols-1 md:grid-cols-4 gap-4 z-10 border-t border-white/5 pt-6 mt-4">
          {houses.map((house, index) => {
            const isTurn = isRapidFire 
              ? house.id === currentRapidHouse.id
              : index === activeHouseIndex || index === passingHouseIndex;

            const rankOfThisHouse = sortedHouses.findIndex((h) => h.id === house.id) + 1;

            return (
              <motion.div
                key={house.id}
                animate={isTurn ? { scale: 1.02, y: -4 } : { scale: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className={`p-5 rounded-2xl border backdrop-blur-md flex flex-col justify-between text-left transition-all relative overflow-hidden group shadow-lg ${
                  isTurn 
                    ? `bg-[#0f111a]/95 border-indigo-500/30 shadow-[0_0_20px_rgba(99,102,241,0.1)]`
                    : `bg-[#0f111a]/55 border-white/5 opacity-60`
                }`}
              >
                {/* Visual Glow */}
                <div 
                  className="absolute top-0 right-0 w-16 h-16 rounded-full blur-2xl -mr-8 -mt-8 opacity-40 group-hover:opacity-75 transition-opacity" 
                  style={{ backgroundColor: `${house.color}40` }}
                />

                <div className="relative z-10">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center gap-2">
                      <span 
                        className="w-3 h-3 rounded-full inline-block border border-white/20" 
                        style={{ backgroundColor: house.color }} 
                      />
                      <h4 className="text-sm font-black tracking-tight text-white/90">{house.name}</h4>
                    </div>
                    <span className="text-[10px] text-white/30 uppercase tracking-widest font-mono font-bold">RANK {rankOfThisHouse}</span>
                  </div>
                  <p className="text-[9px] text-white/40 font-bold uppercase tracking-widest font-mono">Active Lineup</p>
                  <p className="text-xs text-white/80 mt-1 truncate leading-none font-light">{house.participants}</p>
                </div>
                
                <div className="mt-4 flex justify-between items-baseline border-t border-white/5 pt-2 relative z-10">
                  <span className="text-[10px] font-mono text-white/40 uppercase font-black">Score</span>
                  <span className="text-3xl font-black font-mono tracking-tight text-white">{house.score}</span>
                </div>
              </motion.div>
            );
          })}
        </footer>
      )}

      {/* Corporate branding absolute footer */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-1.5 bg-white/5 border border-white/10 rounded-full pointer-events-none z-10 hidden md:block">
        <p className="text-[8px] text-white/30 uppercase tracking-[0.3em] font-mono font-semibold">
          TMPS International School & College • Educational Technology Division
        </p>
      </div>
    </div>
  );
}
