interface WinScreenProps {
  onPlayAgain: () => void;
}

export default function WinScreen({ onPlayAgain }: WinScreenProps) {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center"
      style={{ background: "linear-gradient(135deg, #1A6B37 0%, #27AE60 50%, #52D68A 100%)" }}>

      {/* Confetti-like dots */}
      {Array.from({ length: 20 }).map((_, i) => (
        <div key={i} style={{
          position: "absolute",
          left: `${Math.abs((i * 137) % 100)}%`,
          top: `${Math.abs((i * 97) % 80)}%`,
          width: `${8 + (i % 4) * 4}px`,
          height: `${8 + (i % 4) * 4}px`,
          background: ["#FFD700", "#FF6B6B", "#87CEEB", "#FF8C42", "#98FB98"][i % 5],
          borderRadius: "50%",
          opacity: 0.7,
        }} />
      ))}

      <div style={{
        background: "rgba(255,255,255,0.95)",
        borderRadius: "28px",
        padding: "40px 56px",
        boxShadow: "0 12px 48px rgba(0,0,0,0.3), 0 0 0 6px #FFD700",
        textAlign: "center",
        maxWidth: "480px",
        width: "90%",
        position: "relative",
        zIndex: 10,
      }}>
        <div style={{ fontSize: "64px", marginBottom: "8px" }}>🎉</div>

        <h1 style={{
          fontFamily: "Arial Rounded MT Bold, Arial Black, sans-serif",
          fontSize: "36px",
          fontWeight: 900,
          color: "#1A6B37",
          margin: "0 0 8px 0",
        }}>
          You Escaped!
        </h1>

        <p style={{
          fontSize: "16px",
          color: "#555",
          fontFamily: "Arial, sans-serif",
          marginBottom: "8px",
          lineHeight: 1.5,
        }}>
          You made it to the classroom door! <br />
          <strong>The brAIniacs are proud.</strong>
        </p>

        <p style={{
          fontSize: "14px",
          color: "#888",
          fontFamily: "Arial, sans-serif",
          marginBottom: "28px",
          fontStyle: "italic",
        }}>
          "Wisdom is knowing which textbook platforms to trust."
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <button
            onClick={onPlayAgain}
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
            🔄 Play Again
          </button>
        </div>
      </div>
    </div>
  );
}
