import { useState } from "react";
import { QuizState, House } from "../types";
import { Edit3, Check, RefreshCcw, Plus, Minus, Users, ShieldAlert } from "lucide-react";

interface ScoreOperatorPanelProps {
  quizState: QuizState;
  onUpdateState: (newState: QuizState) => void;
  onTriggerAction: (action: string) => void;
}

export default function ScoreOperatorPanel({ quizState, onUpdateState, onTriggerAction }: ScoreOperatorPanelProps) {
  const [editingHouseId, setEditingHouseId] = useState<string | null>(null);
  const [tempHouse, setTempHouse] = useState<House | null>(null);
  const [manualAdjustment, setManualAdjustment] = useState<{ [key: string]: string }>({});

  const { houses } = quizState;

  const handleEditClick = (house: House) => {
    setEditingHouseId(house.id);
    setTempHouse({ ...house });
  };

  const handleSaveClick = () => {
    if (tempHouse) {
      const updatedHouses = houses.map((h) => (h.id === tempHouse.id ? tempHouse : h));
      onUpdateState({ ...quizState, houses: updatedHouses });
      setEditingHouseId(null);
      setTempHouse(null);
    }
  };

  const handleFieldChange = (field: keyof House, value: string) => {
    if (tempHouse) {
      setTempHouse({ ...tempHouse, [field]: value });
    }
  };

  // Point adjusters
  const adjustScore = (houseId: string, amount: number) => {
    const updatedHouses = houses.map((h) => {
      if (h.id === houseId) {
        return { ...h, score: Math.max(0, h.score + amount) };
      }
      return h;
    });
    onUpdateState({ ...quizState, houses: updatedHouses });
  };

  const handleCustomSubmit = (houseId: string) => {
    const textVal = manualAdjustment[houseId] || "";
    const numVal = parseInt(textVal);
    if (!isNaN(numVal)) {
      adjustScore(houseId, numVal);
      setManualAdjustment({ ...manualAdjustment, [houseId]: "" });
    }
  };

  return (
    <div className="p-6 bg-[#05060a] text-[#f8fafc] min-h-screen font-sans relative overflow-hidden">
      {/* Background Glows matching the Sophisticated Dark design */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-900/10 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] left-[-10%] w-[40%] h-[40%] bg-emerald-900/10 rounded-full blur-[120px]"></div>
      </div>

      <div className="max-w-6xl mx-auto flex flex-col gap-6 relative z-10">
        
        {/* Header Block */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-[#0f111a]/80 border border-white/5 p-4 rounded-[22px] gap-4 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <Edit3 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-black uppercase tracking-tight text-white/90">Score Operator Desk</h1>
              <p className="text-xs text-white/40 font-mono font-bold">Real-time point audits & roster modifications</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onTriggerAction("undo")}
              id="btn-score-undo"
              className="bg-white/5 border border-white/10 hover:border-indigo-500/30 px-3 py-1.5 rounded-lg text-xs font-mono font-bold hover:text-white cursor-pointer transition-all"
            >
              UNDO STATE
            </button>
            <button
              onClick={() => {
                if (confirm("Are you sure you want to reset all team scores back to 0?")) {
                  const updatedHouses = houses.map(h => ({ ...h, score: 0 }));
                  onUpdateState({ ...quizState, houses: updatedHouses });
                }
              }}
              id="btn-score-reset"
              className="bg-rose-500/10 border border-rose-500/20 hover:border-rose-500/40 hover:bg-rose-500/15 px-3 py-1.5 rounded-lg text-xs font-mono font-bold text-rose-400 cursor-pointer transition-all"
            >
              RESET ALL SCORES
            </button>
          </div>
        </div>

        {/* Houses scoring control deck */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {houses.map((house) => {
            const isEditing = editingHouseId === house.id;

             return (
              <div 
                key={house.id}
                className="bg-[#0f111a]/60 border border-white/5 rounded-3xl p-6 backdrop-blur flex flex-col justify-between shadow-2xl relative overflow-hidden"
              >
                {/* Decorative border line */}
                <div 
                  className="absolute left-0 top-0 bottom-0 w-1.5" 
                  style={{ backgroundColor: house.color }} 
                />

                {isEditing && tempHouse ? (
                  /* EDITING MODE FORM */
                  <div className="space-y-4 text-left pl-3">
                    <h3 className="text-sm font-black uppercase tracking-widest font-mono" style={{ color: house.color }}>
                      Edit {house.name} Profile
                    </h3>

                    <div className="space-y-3">
                      <div>
                        <label className="block text-[10px] font-mono text-white/40 font-bold uppercase mb-1">
                          House Name
                        </label>
                        <input
                          type="text"
                          value={tempHouse.name}
                          onChange={(e) => handleFieldChange("name", e.target.value)}
                          className="w-full bg-black/40 border border-white/10 rounded-lg p-2.5 text-sm text-slate-200 focus:border-indigo-500/40 outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-mono text-white/40 font-bold uppercase mb-1">
                          Team Motto / Name
                        </label>
                        <input
                          type="text"
                          value={tempHouse.teamName}
                          onChange={(e) => handleFieldChange("teamName", e.target.value)}
                          className="w-full bg-black/40 border border-white/10 rounded-lg p-2.5 text-sm text-slate-200 focus:border-indigo-500/40 outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-mono text-white/40 font-bold uppercase mb-1">
                          Captain Name
                        </label>
                        <input
                          type="text"
                          value={tempHouse.captainName}
                          onChange={(e) => handleFieldChange("captainName", e.target.value)}
                          className="w-full bg-black/40 border border-white/10 rounded-lg p-2.5 text-sm text-slate-200 focus:border-indigo-500/40 outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-mono text-white/40 font-bold uppercase mb-1">
                          Roster / Participants
                        </label>
                        <textarea
                          rows={2}
                          value={tempHouse.participants}
                          onChange={(e) => handleFieldChange("participants", e.target.value)}
                          className="w-full bg-black/40 border border-white/10 rounded-lg p-2.5 text-sm text-slate-200 focus:border-indigo-500/40 outline-none resize-none"
                        />
                      </div>
                    </div>

                    <div className="flex gap-2 pt-2">
                      <button
                        onClick={handleSaveClick}
                        id={`btn-save-house-edit-${house.id}`}
                        className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs px-4 py-2 rounded-lg cursor-pointer transition-all"
                      >
                        <Check className="w-3.5 h-3.5" /> SAVE PROFILE
                      </button>
                      <button
                        onClick={() => {
                          setEditingHouseId(null);
                          setTempHouse(null);
                        }}
                        id={`btn-cancel-house-edit-${house.id}`}
                        className="bg-white/5 border border-white/10 hover:border-indigo-500/30 text-xs font-bold px-4 py-2 rounded-lg cursor-pointer text-white/80 transition-all"
                      >
                        CANCEL
                      </button>
                    </div>
                  </div>
                ) : (
                  /* DEFAULT SCORECARD VIEW */
                  <div className="pl-3 flex flex-col justify-between h-full gap-6">
                    {/* Header */}
                    <div className="flex justify-between items-start">
                      <div className="text-left">
                        <div className="flex items-center gap-2">
                          <span className="w-3 h-3 rounded-full" style={{ backgroundColor: house.color }} />
                          <h2 className="text-lg font-black uppercase text-white/90">{house.name}</h2>
                        </div>
                        <p className="text-xs text-white/40 font-mono mt-0.5 font-bold">{house.teamName}</p>
                      </div>

                      <button
                        onClick={() => handleEditClick(house)}
                        id={`btn-edit-house-${house.id}`}
                        className="flex items-center gap-1.5 bg-white/5 border border-white/10 hover:border-indigo-500/30 px-3 py-1.5 rounded-lg text-xs font-mono font-bold text-white/80 cursor-pointer transition-all"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> EDIT ROSTER
                      </button>
                    </div>

                    {/* Stats details */}
                    <div className="grid grid-cols-2 gap-4 bg-black/30 p-4 rounded-2xl border border-white/5 text-left">
                      <div>
                        <span className="text-[10px] font-mono text-white/40 font-bold uppercase block">
                          Captain
                        </span>
                        <span className="text-sm font-bold text-white/80 mt-0.5 block">{house.captainName}</span>
                      </div>
                      <div>
                        <span className="text-[10px] font-mono text-white/40 font-bold uppercase block">
                          Roster size
                        </span>
                        <span className="text-xs font-medium text-white/60 mt-0.5 block truncate font-light">
                          {house.participants}
                        </span>
                      </div>
                    </div>

                    {/* Score panel */}
                    <div className="flex items-center justify-between border-t border-white/5 pt-4 gap-4">
                      <div className="text-left">
                        <span className="text-[10px] font-mono text-white/40 font-bold uppercase block">
                          Points Audit
                        </span>
                        <span className="text-4xl font-black font-mono tracking-tighter text-white/90">{house.score}</span>
                      </div>

                      {/* Score adjustments */}
                      <div className="flex flex-col gap-3">
                        {/* Quick Presets */}
                        <div className="flex gap-2">
                          <button
                            onClick={() => adjustScore(house.id, 100)}
                            id={`btn-score-p100-${house.id}`}
                            className="bg-emerald-500/10 border border-emerald-500/20 hover:border-emerald-500/40 hover:bg-emerald-500/15 text-emerald-400 font-mono font-bold text-xs px-2.5 py-1.5 rounded-lg cursor-pointer transition-all"
                          >
                            +100
                          </button>
                          <button
                            onClick={() => adjustScore(house.id, 50)}
                            id={`btn-score-p50-${house.id}`}
                            className="bg-emerald-500/10 border border-emerald-500/20 hover:border-emerald-500/40 hover:bg-emerald-500/15 text-emerald-400 font-mono font-bold text-xs px-2.5 py-1.5 rounded-lg cursor-pointer transition-all"
                          >
                            +50
                          </button>
                          <button
                            onClick={() => adjustScore(house.id, -50)}
                            id={`btn-score-m50-${house.id}`}
                            className="bg-rose-500/10 border border-rose-500/20 hover:border-rose-500/40 hover:bg-rose-500/15 text-rose-400 font-mono font-bold text-xs px-2.5 py-1.5 rounded-lg cursor-pointer transition-all"
                          >
                            -50
                          </button>
                          <button
                            onClick={() => adjustScore(house.id, -100)}
                            id={`btn-score-m100-${house.id}`}
                            className="bg-rose-500/10 border border-rose-500/20 hover:border-rose-500/40 hover:bg-rose-500/15 text-rose-400 font-mono font-bold text-xs px-2.5 py-1.5 rounded-lg cursor-pointer transition-all"
                          >
                            -100
                          </button>
                        </div>

                        {/* Custom Adjustment Input */}
                        <div className="flex gap-1.5">
                          <input
                            type="number"
                            placeholder="Points"
                            value={manualAdjustment[house.id] || ""}
                            onChange={(e) => setManualAdjustment({ ...manualAdjustment, [house.id]: e.target.value })}
                            className="w-20 bg-black/40 border border-white/10 rounded-lg p-1.5 text-xs font-mono text-center outline-none text-white focus:border-indigo-500/40"
                          />
                          <button
                            onClick={() => handleCustomSubmit(house.id)}
                            id={`btn-score-custom-apply-${house.id}`}
                            className="bg-white/5 hover:bg-white/10 text-[10px] font-mono font-bold uppercase px-3 py-1.5 rounded-lg border border-white/10 hover:border-indigo-500/30 text-white/80 cursor-pointer transition-all"
                          >
                            Add
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

      </div>
    </div>
  );
}
