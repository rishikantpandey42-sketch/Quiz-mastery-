import { Settings, Tv, Edit3, Monitor, Trophy } from "lucide-react";
import { motion } from "motion/react";

interface RoleSelectorProps {
  onSelectRole: (role: "admin" | "quizmaster" | "scoreoperator" | "projector") => void;
  schoolName: string;
  quizName: string;
}

export default function RoleSelector({ onSelectRole, schoolName, quizName }: RoleSelectorProps) {
  const roles = [
    {
      id: "projector" as const,
      title: "Projector Mode",
      subtitle: "AUDITORIUM DISPLAY",
      desc: "Premium television-style full screen scoreboard and question card. No admin controls.",
      icon: Monitor,
      color: "from-purple-500/20 to-indigo-500/20 border-purple-500/30 text-purple-200 shadow-purple-500/10",
      iconColor: "text-purple-400"
    },
    {
      id: "quizmaster" as const,
      title: "Quiz Master",
      subtitle: "HOST CONTROL PANEL",
      desc: "Trigger timers, control pass logic, next/prev questions, and verify correct or wrong answers.",
      icon: Tv,
      color: "from-blue-500/20 to-cyan-500/20 border-blue-500/30 text-blue-200 shadow-blue-500/10",
      iconColor: "text-blue-400"
    },
    {
      id: "scoreoperator" as const,
      title: "Score Operator",
      subtitle: "REALTIME SCORING",
      desc: "Manage manual score additions, edits, and general team adjustments on the fly.",
      icon: Edit3,
      color: "from-emerald-500/20 to-teal-500/20 border-emerald-500/30 text-emerald-200 shadow-emerald-500/10",
      iconColor: "text-emerald-400"
    },
    {
      id: "admin" as const,
      title: "Admin Dashboard",
      subtitle: "SETUP & STATISTICS",
      desc: "Import questions, customize houses and school logo, create quiz events, and download score reports.",
      icon: Settings,
      color: "from-pink-500/20 to-rose-500/20 border-pink-500/30 text-pink-200 shadow-pink-500/10",
      iconColor: "text-pink-400"
    }
  ];

  return (
    <div className="min-h-screen bg-[#05060a] text-[#f8fafc] flex flex-col items-center justify-center p-6 relative overflow-hidden font-sans">
      {/* Background Gradients */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-900/20 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-900/10 rounded-full blur-[120px]"></div>
      </div>

      {/* Main Container */}
      <div className="w-full max-w-5xl z-10 flex flex-col items-center text-center">
        {/* School Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-4"
        >
          <div className="inline-flex items-center gap-2 bg-white/5 border border-white/10 px-4 py-2 rounded-full text-white/80 font-mono text-xs tracking-wider uppercase backdrop-blur-md">
            <Trophy className="w-4 h-4 text-indigo-400" />
            {schoolName || "TMPS International School & College"}
          </div>
        </motion.div>

        {/* Title */}
        <motion.h1
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="text-4xl md:text-6xl font-black tracking-tight mb-4 bg-gradient-to-r from-white via-slate-100 to-indigo-300 bg-clip-text text-transparent"
        >
          {quizName || "TMPS QUIZ ARENA"}
        </motion.h1>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="text-white/60 text-sm md:text-base max-w-2xl mb-12 font-light"
        >
          An interactive, multi-role television-style live quiz platform designed for auditorium projectors and seamless real-time scoring. Select your interface to begin:
        </motion.p>

        {/* Roles Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full px-4">
          {roles.map((role, idx) => (
            <motion.button
              key={role.id}
              onClick={() => onSelectRole(role.id)}
              id={`btn-select-role-${role.id}`}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 + idx * 0.08 }}
              className={`group flex flex-col text-left p-6 rounded-[22px] bg-[#0f111a]/80 border border-white/5 shadow-2xl backdrop-blur-xl transition-all duration-300 hover:scale-[1.02] hover:border-indigo-500/30 cursor-pointer outline-none focus:ring-2 focus:ring-indigo-500/50`}
            >
              <div className="flex items-start justify-between w-full mb-4">
                <div className="flex flex-col">
                  <span className="text-[10px] font-mono tracking-widest font-black text-indigo-400 uppercase">
                    {role.subtitle}
                  </span>
                  <h2 className="text-xl md:text-2xl font-extrabold mt-1 text-white/90 group-hover:text-white transition-colors">
                    {role.title}
                  </h2>
                </div>
                <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-indigo-400 group-hover:scale-110 group-hover:bg-indigo-500/10 group-hover:border-indigo-500/30 transition-all duration-300">
                  <role.icon className="w-6 h-6" />
                </div>
              </div>
              <p className="text-sm text-white/60 leading-relaxed font-light">
                {role.desc}
              </p>
            </motion.button>
          ))}
        </div>

        {/* Info Footer */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="mt-16 px-4 py-1.5 bg-white/5 border border-white/10 rounded-full"
        >
          <p className="text-[9px] text-white/40 uppercase tracking-[0.3em]">
            TMPS QUIZ ARENA v2.0 • BUILT WITH REALTIME SYNCHRONIZATION
          </p>
        </motion.div>
      </div>
    </div>
  );
}
