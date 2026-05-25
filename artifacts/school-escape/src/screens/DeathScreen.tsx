interface DeathScreenProps {
  lives: number;
  stage: number;
  onRetry: () => void;
  onMenu: () => void;
}

const stage1Taunts = [
  "Did that textbook platform look suspicious? 🤔",
  "The floor is a social construct. You fell anyway.",
  "Physics: F. Survival: Also F.",
  "Even the janitor doesn't fall like that.",
];

const stage2Taunts = [
  "Red students ≠ friendly students. Lesson learned. 🔴",
  "The fake door had 'TRAP' written all over it. Almost literally.",
  "Running INTO the students was bold. Boldly wrong.",
  "The REAL door was up top. UP. T-O-P. Up top.",
  "You got baited by a fake door. The brAIniacs are disappointed.",
];

export default function DeathScreen({ lives, stage, onRetry, onMenu }: DeathScreenProps) {
  const taunts = stage === 2 ? stage2Taunts : stage1Taunts;
  const msg = taunts[Math.floor(Math.random() * taunts.length)];
  const isGameOver = lives <= 0;

  return (
    <div
      className="w-full h-full flex flex-col items-center justify-center"
      style={{ background: "linear-gradient(135deg, #1A1A2E 0%, #16213E 50%, #0F3460 100%)" }}
    >
      <div
        style={{
          background: "rgba(255,255,255,0.96)",
          borderRadius: "28px",
          padding: "36px 52px",
          boxShadow: "0 12px 48px rgba(0,0,0,0.5), 0 0 0 5px #E74C3C",
          textAlign: "center",
          maxWidth: "460px",
          width: "90%",
        }}
      >
        <div style={{ fontSize: "56px", marginBottom: "8px" }}>
          {isGameOver ? "💀" : "😵"}
        </div>

        <h1
          style={{
            fontFamily: "Arial Rounded MT Bold, Arial Black, sans-serif",
            fontSize: "30px",
            fontWeight: 900,
            color: "#C0392B",
            margin: "0 0 8px 0",
          }}
        >
          {isGameOver ? "Game Over!" : stage === 2 ? "Got Caught!" : "You Fell!"}
        </h1>

        {!isGameOver && (
          <div style={{ display: "flex", justifyContent: "center", gap: "6px", marginBottom: "10px" }}>
            {Array.from({ length: lives }).map((_, i) => (
              <span key={i} style={{ fontSize: "22px" }}>❤️</span>
            ))}
          </div>
        )}

        <div
          style={{
            background: "#FFF3CD",
            border: "2px solid #FFD700",
            borderRadius: "10px",
            padding: "10px 14px",
            marginBottom: "14px",
          }}
        >
          <p style={{ fontSize: "14px", color: "#555", fontFamily: "Arial, sans-serif",
                      fontStyle: "italic", margin: 0 }}>
            "{msg}"
          </p>
        </div>

        {stage === 2 && !isGameOver && (
          <p style={{ fontSize: "12px", color: "#888", marginBottom: "6px", fontFamily: "Arial, sans-serif" }}>
            <strong>Tip:</strong> Jump OVER the red students or escape to the top platforms.
            The real door is on the elevated path!
          </p>
        )}

        <p style={{ fontSize: "13px", color: "#aaa", marginBottom: "24px", fontFamily: "Arial, sans-serif" }}>
          {isGameOver
            ? "No lives left. Time to hit the books."
            : `${lives} ${lives === 1 ? "life" : "lives"} remaining.`}
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {!isGameOver && (
            <button
              onClick={onRetry}
              style={{
                background: "linear-gradient(135deg, #E74C3C, #C0392B)",
                color: "white", border: "none",
                padding: "14px 36px", fontSize: "18px", fontWeight: 900,
                fontFamily: "Arial Rounded MT Bold, Arial, sans-serif",
                borderRadius: "14px", cursor: "pointer",
                boxShadow: "0 5px 0 #922B21",
              }}
            >
              🔄 Try Again — Stage {stage}
            </button>
          )}
          <button
            onClick={onMenu}
            style={{
              background: isGameOver
                ? "linear-gradient(135deg, #E74C3C, #C0392B)"
                : "linear-gradient(135deg, #7F8C8D, #5D6D7E)",
              color: "white", border: "none",
              padding: "12px 32px", fontSize: "15px", fontWeight: 700,
              fontFamily: "Arial Rounded MT Bold, Arial, sans-serif",
              borderRadius: "12px", cursor: "pointer",
              boxShadow: isGameOver ? "0 5px 0 #922B21" : "0 4px 0 #4A5568",
            }}
          >
            {isGameOver ? "🔄 Start Over" : "🏠 Main Menu"}
          </button>
        </div>
      </div>
    </div>
  );
}
