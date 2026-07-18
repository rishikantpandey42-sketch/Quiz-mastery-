export interface House {
  id: string;
  name: string;
  teamName: string;
  captainName: string;
  participants: string;
  color: string; // Hex color
  bgGradient: string; // Tailwind gradient classes
  score: number;
}

export interface Question {
  id: string;
  category: "6-8" | "9-12";
  round: number; // 1 to 5
  houseIndex: number | null; // For normal rounds: 0=Red, 1=Blue, 2=Green, 3=Yellow
  questionNum: number;
  text: string;
  correctAnswer: string;
  image?: string;
  audio?: string;
  video?: string;
  difficulty: "Easy" | "Medium" | "Hard";
  explanation?: string;
}

export interface QuizEvent {
  id: string;
  name: string;
  createdAt: string;
}

export interface Round {
  number: number;
  name: string;
  theme: string; // Description or theme of the round
}

export interface QuizState {
  currentEventId: string;
  currentCategory: "6-8" | "9-12";
  currentRoundIndex: number; // 0 to 4
  currentQuestionIndex: number; // 0 to 7 (for rounds 1-4) or 0 to 4 (for round 5)
  activeHouseIndex: number; // Whichever house the question originally belongs to (0 to 3)
  
  // Normal rounds pass logic
  passingHouseIndex: number | null; // If passed, who has it now. Null means original house
  passCount: number; // how many passes have occurred (0, 1, 2)
  passHistory: number[]; // house indices who have already attempted this question
  
  // Question status
  questionState: "unread" | "active" | "correct" | "wrong" | "passed" | "closed";
  revealAnswer: boolean;
  
  // Timer state
  timerDuration: number; // Configured duration (30, 45, 60)
  timerSeconds: number; // Current ticking seconds
  timerRunning: boolean;

  // Rapid fire state
  rapidFireActiveHouseIndex: number; // Which house is currently doing their rapid fire (0 to 3)
  rapidFireQuestionIndex: number; // 0 to 4
  rapidFireAttempt: number; // 1, 2, 3

  // Core metadata
  schoolName: string;
  schoolLogo: string;
  quizName: string;
  theme: "premium-dark" | "cyberpunk" | "royal";

  // Data
  houses: House[];
}

export interface QuizAction {
  type: string;
  payload?: any;
}
