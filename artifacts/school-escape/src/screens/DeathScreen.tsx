interface DeathScreenProps {
  lives: number;
  onRetry: () => void;
  onMenu: () => void;
}

const trollMessages = [
  "Did that textbook platform look suspicious to you? 🤔",
  "The floor is a social construct. You fell anyway.",
  "Physics class: F. Survival class: Also F.",
  "Even the janitor doesn't fall that badly.",
  "That gap was clearly labeled 'Do Not Jump Here'... wasn't it?",
];

export default function DeathScreen({ lives, onRetry, onMenu }: DeathScreenProps) {
  const msg = trollMessages[Math.floor(Math.random() * trollMessages.length)];
  const isGameOver = lives <= 0;

  return (
    <div className="w-full h-full flex flex-col items-center justify-center"
      style={{ background: "linear-gradient(135deg, #1A1A2E 0%, #16213E 50%, #0F3460 100%)" }}>

      <div style={{
        background: "rgba(255,255,255,0.96)",
        borderRadius: "28px",
        padding: "36px 52px",
        boxShadow: "0 12px 48px rgba(0,0,0,0.5), 0 0 0 5px #E74C3C",
        textAlign: "center",
        maxWidth: "460px",
        width: "90%",
        position: "relative",
        zIndex: 10,
      }}>
        <div style={{ fontSize: "56px", marginBottom: "8px" }}>
          {isGameOver ? "💀" : "😵"}
        </div>

        <h1 style={{
          fontFamily: "Arial Rounded MT Bold, Arial Black, sans-serif",
          fontSize: "32px",
          fontWeight: 900,
          color: "#C0392B",
          margin: "0 0 8px 0",
        }}>
          {isGameOver ? "Game Over!" : "You Fell!"}
        </h1>

        {!isGameOver && (
          <div style={{
            display: "flex",
            justifyContent: "center",
            gap: "6px",
            marginBottom: "12px",
          }}>
            {Array.from({ length: lives }).map((_, i) => (
              <span key={i} style={{ fontSize: "22px" }}>❤️</span>
            ))}
          </div>
        )}

        <p style={{
          fontSize: "14px",
          color: "#555",
          fontFamily: "Arial, sans-serif",
          marginBottom: "8px",
          lineHeight: 1.5,
          fontStyle: "italic",
        }}>
          "{msg}"
        </p>

        {isGameOver ? (
          <p style={{ fontSize: "13px", color: "#888", marginBottom: "24px" }}>
            You've run out of lives. Better study harder next time.
          </p>
        ) : (
          <p style={{ fontSize: "13px", color: "#888", marginBottom: "24px" }}>
            {lives} {lives === 1 ? "life" : "lives"} remaining. Don't waste it!
          </p>
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {!isGameOver && (
            <button
              onClick={onRetry}
              style={{
                background: "linear-gradient(135deg, #E74C3C, #C0392B)",
                color: "white",
                border: "none",
                padding: "14px 36px",
                fontSize: "18px",
                fontWeight: 900,
                fontFamily: "Arial Rounded MT Bold, Arial, sans-serif",
                borderRadius: "14px",
                cursor: "pointer",
                boxShadow: "0 5px 0 #922B21",
              }}
            >
              🔄 Try Again
            </button>
          )}
          <button
            onClick={onMenu}
            style={{
              background: isGameOver
                ? "linear-gradient(135deg, #E74C3C, #C0392B)"
                : "linear-gradient(135deg, #7F8C8D, #5D6D7E)",
              color: "white",
              border: "none",
              padding: "12px 32px",
              fontSize: "15px",
              fontWeight: 700,
              fontFamily: "Arial Rounded MT Bold, Arial, sans-serif",
              borderRadius: "12px",
              cursor: "pointer",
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
