interface TitleScreenProps {
  soundOn: boolean;
  onToggleSound: () => void;
  onStart: () => void;
}

export default function TitleScreen({ soundOn, onToggleSound, onStart }: TitleScreenProps) {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center relative overflow-hidden"
      style={{ background: "linear-gradient(180deg, #87CEEB 0%, #B0E0FF 60%, #6DC24B 60%, #5A9E38 100%)" }}>

      {/* Clouds */}
      {[
        { left: "5%", top: "8%", scale: 1.2 },
        { left: "25%", top: "5%", scale: 0.8 },
        { left: "60%", top: "10%", scale: 1 },
        { left: "80%", top: "6%", scale: 0.9 },
      ].map((c, i) => (
        <div key={i} style={{
          position: "absolute",
          left: c.left,
          top: c.top,
          transform: `scale(${c.scale})`,
          opacity: 0.9,
        }}>
          <div style={{
            position: "relative",
            width: "90px",
            height: "40px",
          }}>
            <div style={{
              position: "absolute",
              width: "60px",
              height: "35px",
              background: "white",
              borderRadius: "50%",
              top: "5px",
              left: "10px",
            }} />
            <div style={{
              position: "absolute",
              width: "45px",
              height: "30px",
              background: "white",
              borderRadius: "50%",
              top: "10px",
              left: "0",
            }} />
            <div style={{
              position: "absolute",
              width: "40px",
              height: "28px",
              background: "white",
              borderRadius: "50%",
              top: "12px",
              left: "45px",
            }} />
          </div>
        </div>
      ))}

      {/* School building in background */}
      <div style={{
        position: "absolute",
        bottom: "36%",
        right: "5%",
        width: "140px",
        height: "100px",
        background: "#E8D5B0",
        border: "3px solid #C4A882",
        borderRadius: "4px 4px 0 0",
      }}>
        <div style={{
          position: "absolute",
          top: "-30px",
          left: "50%",
          transform: "translateX(-50%)",
          width: 0,
          height: 0,
          borderLeft: "30px solid transparent",
          borderRight: "30px solid transparent",
          borderBottom: "30px solid #CC4444",
        }} />
        {[0, 1, 2].map((i) => (
          <div key={i} style={{
            position: "absolute",
            width: "24px",
            height: "28px",
            background: "#87CEEB",
            border: "2px solid #C4A882",
            top: "18px",
            left: `${10 + i * 38}px`,
            borderRadius: "2px",
          }} />
        ))}
        <div style={{
          position: "absolute",
          bottom: "0",
          left: "50%",
          transform: "translateX(-50%)",
          width: "28px",
          height: "35px",
          background: "#8B4513",
          borderRadius: "4px 4px 0 0",
        }} />
      </div>

      {/* Warning banner */}
      <div style={{
        position: "absolute",
        top: "12px",
        left: "50%",
        transform: "translateX(-50%)",
        background: "rgba(0,0,0,0.75)",
        color: "#FFD700",
        padding: "6px 24px",
        borderRadius: "12px",
        fontSize: "13px",
        fontWeight: "bold",
        fontFamily: "Arial Rounded MT Bold, Arial, sans-serif",
        border: "2px solid rgba(255,215,0,0.4)",
        whiteSpace: "nowrap",
        textAlign: "center",
        maxWidth: "90vw",
      }}>
        ⚠️ "Some lessons cannot be escaped… especially the ones you don't see coming."
      </div>

      {/* Main title card */}
      <div style={{
        background: "rgba(255,255,255,0.92)",
        borderRadius: "28px",
        padding: "32px 48px",
        boxShadow: "0 12px 48px rgba(0,0,0,0.25), 0 0 0 6px #FFD700",
        textAlign: "center",
        maxWidth: "520px",
        width: "90%",
        position: "relative",
        zIndex: 10,
      }}>
        {/* Game subtitle */}
        <div style={{
          fontSize: "13px",
          color: "#888",
          letterSpacing: "0.15em",
          textTransform: "uppercase",
          fontFamily: "Arial, sans-serif",
          marginBottom: "4px",
        }}>
          A brAIniacs Production
        </div>

        {/* Main title */}
        <h1 style={{
          fontFamily: "Arial Rounded MT Bold, Arial Black, sans-serif",
          fontSize: "clamp(28px, 5vw, 44px)",
          fontWeight: 900,
          color: "#2C3E50",
          margin: "8px 0 0 0",
          lineHeight: 1.1,
          textShadow: "3px 3px 0 rgba(0,0,0,0.08)",
        }}>
          🏃 School Escape
        </h1>
        <div style={{
          fontFamily: "Arial Rounded MT Bold, Arial, sans-serif",
          fontSize: "clamp(13px, 2vw, 18px)",
          fontWeight: 700,
          color: "#E74C3C",
          marginBottom: "20px",
          letterSpacing: "0.05em",
        }}>
          The brAIniacs Edition
        </div>

        {/* Tagline */}
        <p style={{
          fontSize: "14px",
          color: "#555",
          fontFamily: "Arial, sans-serif",
          marginBottom: "28px",
          lineHeight: 1.5,
        }}>
          Navigate school hallways, collect powerups,<br />
          and reach the classroom door — <strong>if you dare.</strong>
        </p>

        {/* Buttons */}
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <button
            onClick={onStart}
            style={{
              background: "linear-gradient(135deg, #27AE60, #1E8449)",
              color: "white",
              border: "none",
              padding: "16px 40px",
              fontSize: "20px",
              fontWeight: 900,
              fontFamily: "Arial Rounded MT Bold, Arial, sans-serif",
              borderRadius: "16px",
              cursor: "pointer",
              boxShadow: "0 6px 0 #1A6B37, 0 8px 16px rgba(0,0,0,0.2)",
              transform: "translateY(0)",
              transition: "transform 0.1s, box-shadow 0.1s",
              letterSpacing: "0.05em",
            }}
            onMouseDown={(e) => {
              (e.currentTarget as HTMLButtonElement).style.transform = "translateY(4px)";
              (e.currentTarget as HTMLButtonElement).style.boxShadow = "0 2px 0 #1A6B37, 0 4px 8px rgba(0,0,0,0.2)";
            }}
            onMouseUp={(e) => {
              (e.currentTarget as HTMLButtonElement).style.transform = "translateY(0)";
              (e.currentTarget as HTMLButtonElement).style.boxShadow = "0 6px 0 #1A6B37, 0 8px 16px rgba(0,0,0,0.2)";
            }}
          >
            🎮 Start Game — Stage 1
          </button>

          <button
            onClick={onToggleSound}
            style={{
              background: soundOn ? "linear-gradient(135deg, #3498DB, #2471A3)" : "linear-gradient(135deg, #7F8C8D, #5D6D7E)",
              color: "white",
              border: "none",
              padding: "12px 32px",
              fontSize: "15px",
              fontWeight: 700,
              fontFamily: "Arial Rounded MT Bold, Arial, sans-serif",
              borderRadius: "12px",
              cursor: "pointer",
              boxShadow: soundOn ? "0 4px 0 #1A5276" : "0 4px 0 #4A5568",
              transition: "all 0.2s",
            }}
          >
            {soundOn ? "🔊 Sound: ON" : "🔇 Sound: OFF"}
          </button>
        </div>

        {/* Controls hint */}
        <div style={{
          marginTop: "20px",
          padding: "10px 16px",
          background: "#F8F9FA",
          borderRadius: "10px",
          fontSize: "13px",
          color: "#666",
          fontFamily: "Arial, sans-serif",
        }}>
          <strong>Controls:</strong> ← → to move &nbsp;|&nbsp; SPACE / ↑ to jump
        </div>
      </div>

      {/* Footer */}
      <div style={{
        position: "absolute",
        bottom: "10px",
        fontSize: "13px",
        color: "rgba(255,255,255,0.8)",
        fontFamily: "Arial, sans-serif",
        fontWeight: "bold",
        textShadow: "0 1px 3px rgba(0,0,0,0.5)",
      }}>
        Powered by The brAIniacs ✦ v1.0
      </div>
    </div>
  );
}
