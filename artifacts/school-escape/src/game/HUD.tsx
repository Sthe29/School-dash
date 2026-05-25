interface CollectedPowerup {
  id: string;
  type: string;
  label: string;
}

interface HUDProps {
  lives: number;
  powerups: CollectedPowerup[];
  hint: string;
}

const powerupIcons: Record<string, string> = {
  textbook: "📖",
  laptop: "💻",
  energyDrink: "⚡",
  calculator: "🧮",
  backpack: "🎒",
};

export default function HUD({ lives, powerups, hint }: HUDProps) {
  return (
    <>
      {/* Top bar */}
      <div className="absolute top-0 left-0 right-0 flex justify-between items-center px-4 py-2 z-40"
        style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(4px)" }}>
        {/* Lives */}
        <div className="flex items-center gap-2">
          <span style={{ fontFamily: "Arial Rounded MT Bold, Arial, sans-serif", color: "#FFD700", fontWeight: 900, fontSize: "18px" }}>
            ❤️ × {lives}
          </span>
        </div>

        {/* Title */}
        <div style={{
          fontFamily: "Arial Rounded MT Bold, Arial, sans-serif",
          color: "#FFD700",
          fontWeight: 900,
          fontSize: "15px",
          letterSpacing: "0.05em",
          textShadow: "0 2px 4px rgba(0,0,0,0.8)"
        }}>
          🏫 Stage 1 — The Hallway
        </div>

        {/* Powerups collected */}
        <div className="flex items-center gap-1">
          {powerups.map((pu) => (
            <span key={pu.id} title={pu.label} style={{ fontSize: "20px" }}>
              {powerupIcons[pu.type] ?? "⭐"}
            </span>
          ))}
        </div>
      </div>

      {/* Hint tooltip */}
      {hint && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-40">
          <div style={{
            background: "rgba(0,0,0,0.78)",
            color: "#fff",
            padding: "8px 20px",
            borderRadius: "20px",
            fontSize: "16px",
            fontWeight: "bold",
            fontFamily: "Arial Rounded MT Bold, Arial, sans-serif",
            boxShadow: "0 4px 16px rgba(0,0,0,0.4)",
            transition: "opacity 0.5s",
            border: "2px solid rgba(255,215,0,0.5)"
          }}>
            {hint}
          </div>
        </div>
      )}

      {/* Controls reminder */}
      <div className="absolute bottom-2 right-3 z-40" style={{
        fontSize: "11px",
        color: "rgba(255,255,255,0.5)",
        fontFamily: "Arial, sans-serif"
      }}>
        ← → move &nbsp;|&nbsp; Space / ↑ jump
      </div>
    </>
  );
}
