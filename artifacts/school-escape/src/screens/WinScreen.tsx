interface WinScreenProps {
  stage: 1 | 2;
  onNextStage?: () => void;
  onPlayAgain: () => void;
  onMenu: () => void;
}

const confettiColors = ["#FFD700", "#FF6B6B", "#87CEEB", "#FF8C42", "#98FB98", "#DA70D6"];
const confettiDots = Array.from({ length: 24 }, (_, i) => ({
  left: Math.abs((i * 137) % 100),
  top:  Math.abs((i * 97)  % 80),
  size: 8 + (i % 4) * 5,
  color: confettiColors[i % confettiColors.length],
}));

export default function WinScreen({ stage, onNextStage, onPlayAgain, onMenu }: WinScreenProps) {
  const isStage1 = stage === 1;

  return (
    <div
      className="w-full h-full flex flex-col items-center justify-center"
      style={{
        background: isStage1
          ? "linear-gradient(135deg, #1A6B37 0%, #27AE60 50%, #52D68A 100%)"
          : "linear-gradient(135deg, #0F3460 0%, #1A6B8A 50%, #27AEAE 100%)",
      }}
    >
      {/* Confetti */}
      {confettiDots.map((d, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: `${d.left}%`,
            top: `${d.top}%`,
            width: `${d.size}px`,
            height: `${d.size}px`,
            background: d.color,
            borderRadius: "50%",
            opacity: 0.75,
          }}
        />
      ))}

      <div
        style={{
          background: "rgba(255,255,255,0.96)",
          borderRadius: "28px",
          padding: "40px 56px",
          boxShadow: `0 12px 48px rgba(0,0,0,0.3), 0 0 0 6px ${isStage1 ? "#FFD700" : "#7EC8E3"}`,
          textAlign: "center",
          maxWidth: "500px",
          width: "90%",
          position: "relative",
          zIndex: 10,
        }}
      >
        <div style={{ fontSize: "64px", marginBottom: "8px" }}>
          {isStage1 ? "🎉" : "🏆"}
        </div>

        <h1
          style={{
            fontFamily: "Arial Rounded MT Bold, Arial Black, sans-serif",
            fontSize: "34px",
            fontWeight: 900,
            color: isStage1 ? "#1A6B37" : "#0F3460",
            margin: "0 0 6px 0",
          }}
        >
          {isStage1 ? "Stage 1 Complete!" : "YOU ESCAPED! 🏃"}
        </h1>

        <p
          style={{
            fontSize: "15px",
            color: "#555",
            fontFamily: "Arial, sans-serif",
            marginBottom: "6px",
            lineHeight: 1.5,
          }}
        >
          {isStage1 ? (
            <>
              You found the classroom door! <br />
              <strong>Think Stage 2 will be that easy?</strong>
            </>
          ) : (
            <>
              You dodged the students, survived the fake door, <br />
              and climbed to the REAL exit! <br />
              <strong>The brAIniacs salute you.</strong>
            </>
          )}
        </p>

        <p
          style={{
            fontSize: "13px",
            color: "#888",
            fontFamily: "Arial, sans-serif",
            marginBottom: "28px",
            fontStyle: "italic",
          }}
        >
          {isStage1
            ? '"The hallway was just the beginning…"'
            : '"Some escapes require going up, not forward."'}
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {isStage1 && onNextStage && (
            <button
              onClick={onNextStage}
              style={{
                background: "linear-gradient(135deg, #E74C3C, #C0392B)",
                color: "white",
                border: "none",
                padding: "16px 40px",
                fontSize: "19px",
                fontWeight: 900,
                fontFamily: "Arial Rounded MT Bold, Arial, sans-serif",
                borderRadius: "16px",
                cursor: "pointer",
                boxShadow: "0 6px 0 #922B21",
                letterSpacing: "0.05em",
              }}
            >
              🚀 Stage 2 — The Escape
            </button>
          )}

          {!isStage1 && (
            <button
              onClick={onPlayAgain}
              style={{
                background: "linear-gradient(135deg, #27AE60, #1E8449)",
                color: "white",
                border: "none",
                padding: "16px 40px",
                fontSize: "18px",
                fontWeight: 900,
                fontFamily: "Arial Rounded MT Bold, Arial, sans-serif",
                borderRadius: "16px",
                cursor: "pointer",
                boxShadow: "0 6px 0 #1A6B37",
              }}
            >
              🔄 Play Again from Stage 1
            </button>
          )}

          <button
            onClick={onMenu}
            style={{
              background: "linear-gradient(135deg, #7F8C8D, #5D6D7E)",
              color: "white",
              border: "none",
              padding: "11px 28px",
              fontSize: "14px",
              fontWeight: 700,
              fontFamily: "Arial Rounded MT Bold, Arial, sans-serif",
              borderRadius: "12px",
              cursor: "pointer",
              boxShadow: "0 4px 0 #4A5568",
            }}
          >
            🏠 Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}
