import { useEffect, useRef, useState, useCallback } from "react";
import {
  platforms,
  powerups,
  PLAYER_WIDTH,
  PLAYER_HEIGHT,
  GRAVITY,
  JUMP_FORCE,
  MOVE_SPEED,
  PLAYER_START_X,
  PLAYER_START_Y,
  DOOR_X,
  DOOR_Y,
  DOOR_WIDTH,
  DOOR_HEIGHT,
  type PlatformData,
  type PowerupData,
} from "./levelData";
import HUD from "./HUD";

interface GameProps {
  soundOn: boolean;
  lives: number;
  onWin: () => void;
  onDie: () => void;
}

interface CollectedPowerup {
  id: string;
  type: PowerupData["type"];
  label: string;
}

const SCALE = 60; // pixels per world unit
const VIEW_HEIGHT_UNITS = 10;

function aabb(
  ax: number, ay: number, aw: number, ah: number,
  bx: number, by: number, bw: number, bh: number
) {
  return (
    ax - aw / 2 < bx + bw / 2 &&
    ax + aw / 2 > bx - bw / 2 &&
    ay - ah / 2 < by + bh / 2 &&
    ay + ah / 2 > by - bh / 2
  );
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number,
  r: number, color: string
) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

export default function Game({ soundOn, lives, onWin, onDie }: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const stateRef = useRef({
    pos: { x: PLAYER_START_X, y: PLAYER_START_Y },
    vel: { x: 0, y: 0 },
    onGround: false,
    dead: false,
    won: false,
    jumpCooldown: 0,
    speedMult: 1,
    speedTimer: 0,
    fakePlatTriggered: false,
    fakePlatFalling: false,
    fakePlatY: -3.5,
    fakePlatOpacity: 1,
    collected: new Set<string>(),
    floatTime: 0,
    playerFacing: 1, // 1 = right, -1 = left
  });
  const [collected, setCollected] = useState<CollectedPowerup[]>([]);
  const [hint, setHint] = useState("Use ← → to move, SPACE to jump!");
  const [trollMsg, setTrollMsg] = useState(false);
  const collectedRef = useRef<CollectedPowerup[]>([]);
  const rafRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);

  const showHint = useCallback((msg: string) => {
    setHint(msg);
    setTimeout(() => setHint(""), 3000);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setHint(""), 4000);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      keysRef.current.add(e.code);
      e.preventDefault();
    };
    const up = (e: KeyboardEvent) => keysRef.current.delete(e.code);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;

    function resize() {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    function getActivePlatforms(s: typeof stateRef.current): PlatformData[] {
      return platforms.filter(p => {
        if (p.isFake && s.fakePlatFalling) return false;
        return true;
      });
    }

    function worldToScreen(wx: number, wy: number, camX: number, camY: number, cw: number, ch: number) {
      const sx = (wx - camX) * SCALE + cw / 2;
      const sy = ch / 2 - (wy - camY) * SCALE;
      return { sx, sy };
    }

    function drawScene(timestamp: number) {
      const dt = Math.min((timestamp - lastTimeRef.current) / 1000, 0.05);
      lastTimeRef.current = timestamp;
      const s = stateRef.current;
      s.floatTime += dt;

      const cw = canvas.width;
      const ch = canvas.height;

      // --- PHYSICS ---
      if (!s.dead && !s.won) {
        const keys = keysRef.current;

        // Speed timer
        if (s.speedTimer > 0) {
          s.speedTimer -= dt;
          if (s.speedTimer <= 0) s.speedMult = 1;
        }

        // Movement
        const isLeft = keys.has("ArrowLeft") || keys.has("KeyA");
        const isRight = keys.has("ArrowRight") || keys.has("KeyD");
        const isJump = keys.has("Space") || keys.has("ArrowUp") || keys.has("KeyW");

        if (isLeft) { s.vel.x = -MOVE_SPEED * s.speedMult; s.playerFacing = -1; }
        else if (isRight) { s.vel.x = MOVE_SPEED * s.speedMult; s.playerFacing = 1; }
        else s.vel.x = 0;

        s.jumpCooldown -= dt;
        if (isJump && s.onGround && s.jumpCooldown <= 0) {
          s.vel.y = JUMP_FORCE;
          s.onGround = false;
          s.jumpCooldown = 0.15;
        }

        // Gravity
        s.vel.y += GRAVITY * dt;

        // Integrate
        s.pos.x += s.vel.x * dt;
        s.pos.y += s.vel.y * dt;

        // Clamp left
        if (s.pos.x < PLAYER_START_X) {
          s.pos.x = PLAYER_START_X;
          s.vel.x = 0;
        }

        // Fake platform falling
        if (s.fakePlatFalling) {
          s.fakePlatY -= 4 * dt;
          s.fakePlatOpacity = Math.max(0, s.fakePlatOpacity - 2 * dt);
        }

        // Collisions
        s.onGround = false;
        for (const plat of getActivePlatforms(s)) {
          const py = plat.isFake ? s.fakePlatY : plat.y;
          const platTopY = py + plat.height / 2;
          const platBotY = py - plat.height / 2;
          const platLeft = plat.x - plat.width / 2;
          const platRight = plat.x + plat.width / 2;

          const playerLeft = s.pos.x - PLAYER_WIDTH / 2;
          const playerRight = s.pos.x + PLAYER_WIDTH / 2;
          const playerTop = s.pos.y + PLAYER_HEIGHT / 2;
          const playerBot = s.pos.y - PLAYER_HEIGHT / 2;

          if (
            playerRight > platLeft && playerLeft < platRight &&
            playerBot < platTopY && playerTop > platBotY
          ) {
            const overlapBottom = platTopY - playerBot;
            const overlapTop = playerTop - platBotY;
            const overlapLeft = playerRight - platLeft;
            const overlapRight = platRight - playerLeft;
            const minOv = Math.min(overlapBottom, overlapTop, overlapLeft, overlapRight);

            if (minOv === overlapBottom && s.vel.y <= 0) {
              s.pos.y = platTopY + PLAYER_HEIGHT / 2;
              s.vel.y = 0;
              s.onGround = true;

              if (plat.isFake && !s.fakePlatTriggered) {
                s.fakePlatTriggered = true;
                setTrollMsg(true);
                setTimeout(() => {
                  s.fakePlatFalling = true;
                  setTimeout(() => setTrollMsg(false), 2500);
                }, 600);
              }
            } else if (minOv === overlapTop && s.vel.y > 0) {
              s.pos.y = platBotY - PLAYER_HEIGHT / 2;
              s.vel.y = 0;
            } else if (minOv === overlapLeft) {
              s.pos.x = platLeft - PLAYER_WIDTH / 2;
              s.vel.x = 0;
            } else if (minOv === overlapRight) {
              s.pos.x = platRight + PLAYER_WIDTH / 2;
              s.vel.x = 0;
            }
          }
        }

        // Death
        if (s.pos.y < -9 && !s.dead) {
          s.dead = true;
          setTimeout(onDie, 600);
        }

        // Powerups
        for (const pu of powerups) {
          if (s.collected.has(pu.id)) continue;
          if (aabb(s.pos.x, s.pos.y, PLAYER_WIDTH, PLAYER_HEIGHT, pu.x, pu.y, 0.9, 0.9)) {
            s.collected.add(pu.id);
            const entry: CollectedPowerup = { id: pu.id, type: pu.type, label: pu.label };
            collectedRef.current = [...collectedRef.current, entry];
            setCollected([...collectedRef.current]);
            if (pu.type === "energyDrink") { s.speedMult = 1.8; s.speedTimer = 5; showHint("⚡ Speed boost! You're on FIRE!"); }
            else if (pu.type === "textbook") showHint("📖 Textbook collected! Watch your step...");
            else if (pu.type === "calculator") showHint("🧮 Calculator! Obstacles frozen!");
            else if (pu.type === "laptop") showHint("💻 Laptop! Slowing time...");
          }
        }

        // Win
        if (aabb(s.pos.x, s.pos.y, PLAYER_WIDTH, PLAYER_HEIGHT, DOOR_X, DOOR_Y, DOOR_WIDTH, DOOR_HEIGHT) && !s.won) {
          s.won = true;
          setTimeout(onWin, 400);
        }
      }

      // --- CAMERA ---
      const camX = Math.max(PLAYER_START_X, Math.min(s.pos.x, 38));
      const camY = 0;

      // --- DRAW ---
      // Sky gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, ch);
      skyGrad.addColorStop(0, "#87CEEB");
      skyGrad.addColorStop(1, "#C9E8FF");
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, cw, ch);

      // Clouds
      const cloudData = [
        { wx: -5, wy: 5 }, { wx: 5, wy: 6.5 }, { wx: 14, wy: 5.5 },
        { wx: 24, wy: 7 }, { wx: 35, wy: 6 }, { wx: 44, wy: 5 },
      ];
      for (const { wx, wy } of cloudData) {
        const { sx, sy } = worldToScreen(wx, wy, camX, camY, cw, ch);
        ctx.globalAlpha = 0.92;
        ctx.fillStyle = "white";
        ctx.beginPath();
        ctx.ellipse(sx, sy, 55, 28, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(sx + 40, sy + 8, 38, 22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(sx - 35, sy + 8, 32, 20, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Background school building
      {
        const { sx, sy } = worldToScreen(44, 2, camX, camY, cw, ch);
        ctx.fillStyle = "#E8D5B0";
        ctx.fillRect(sx - 80, sy - 70, 160, 100);
        // Roof
        ctx.fillStyle = "#CC4444";
        ctx.beginPath();
        ctx.moveTo(sx - 90, sy - 70);
        ctx.lineTo(sx, sy - 110);
        ctx.lineTo(sx + 90, sy - 70);
        ctx.closePath();
        ctx.fill();
        // Windows
        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = "#87CEEB";
          ctx.fillRect(sx - 55 + i * 45, sy - 55, 28, 32);
          ctx.strokeStyle = "#C4A882";
          ctx.lineWidth = 2;
          ctx.strokeRect(sx - 55 + i * 45, sy - 55, 28, 32);
        }
        // Door
        ctx.fillStyle = "#8B4513";
        ctx.beginPath();
        ctx.roundRect(sx - 18, sy - 22, 36, 52, [6, 6, 0, 0]);
        ctx.fill();
      }

      // Platforms
      for (const plat of platforms) {
        if (plat.isFake && s.fakePlatFalling && s.fakePlatOpacity <= 0) continue;
        const platY = plat.isFake ? s.fakePlatY : plat.y;
        const { sx, sy } = worldToScreen(plat.x, platY, camX, camY, cw, ch);
        const pw = plat.width * SCALE;
        const ph = plat.height * SCALE;

        if (plat.isFake) {
          ctx.globalAlpha = s.fakePlatOpacity;
          // Draw fake platform (looks like a textbook)
          ctx.fillStyle = s.fakePlatTriggered ? "#CC4444" : "#FF8C42";
          ctx.beginPath();
          ctx.roundRect(sx - pw / 2, sy - ph / 2, pw, ph, 6);
          ctx.fill();
          // Book lines
          ctx.strokeStyle = "rgba(255,255,255,0.5)";
          ctx.lineWidth = 2;
          for (let i = 1; i < 4; i++) {
            ctx.beginPath();
            ctx.moveTo(sx - pw / 2 + 8, sy - ph / 2 + i * (ph / 4));
            ctx.lineTo(sx + pw / 2 - 8, sy - ph / 2 + i * (ph / 4));
            ctx.stroke();
          }
          // "📚" emoji above
          ctx.font = `${SCALE * 0.5}px serif`;
          ctx.textAlign = "center";
          ctx.fillText("📚", sx, sy - ph / 2 - 5);
          ctx.globalAlpha = 1;
        } else if (plat.isGround) {
          // Ground: dirt + grass top
          ctx.fillStyle = "#7A5C3A";
          ctx.fillRect(sx - pw / 2, sy - ph / 2, pw, ph);
          // Grass top strip
          ctx.fillStyle = "#5DBB3E";
          ctx.fillRect(sx - pw / 2, sy - ph / 2, pw, 10);
          // Lighter grass highlights
          ctx.fillStyle = "#70D050";
          for (let gi = 0; gi < Math.floor(plat.width * 3); gi++) {
            const gx = sx - pw / 2 + gi * (pw / Math.floor(plat.width * 3)) + 4;
            ctx.fillRect(gx, sy - ph / 2, 3, 6);
          }
        } else {
          // Wooden platform
          ctx.fillStyle = "#C8954E";
          ctx.beginPath();
          ctx.roundRect(sx - pw / 2, sy - ph / 2, pw, ph, 5);
          ctx.fill();
          // Wood grain
          ctx.strokeStyle = "#A07040";
          ctx.lineWidth = 1.5;
          for (let gi = 1; gi < Math.floor(plat.width * 2); gi++) {
            const gx = sx - pw / 2 + gi * (pw / Math.floor(plat.width * 2));
            ctx.beginPath();
            ctx.moveTo(gx, sy - ph / 2 + 3);
            ctx.lineTo(gx, sy + ph / 2 - 3);
            ctx.stroke();
          }
          // Shadow on top edge
          ctx.fillStyle = "#E8A860";
          ctx.fillRect(sx - pw / 2 + 2, sy - ph / 2, pw - 4, 5);
        }
      }

      // Powerups
      for (const pu of powerups) {
        if (s.collected.has(pu.id)) continue;
        const bob = Math.sin(s.floatTime * 2.5 + pu.x) * 0.15;
        const { sx, sy } = worldToScreen(pu.x, pu.y + bob, camX, camY, cw, ch);
        const ps = SCALE * 0.72;

        // Glow
        const grd = ctx.createRadialGradient(sx, sy, 2, sx, sy, ps);
        grd.addColorStop(0, pu.color + "99");
        grd.addColorStop(1, "transparent");
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.arc(sx, sy, ps, 0, Math.PI * 2);
        ctx.fill();

        // Box
        drawRoundedRect(ctx, sx - ps / 2, sy - ps / 2, ps, ps, 8, pu.color);
        ctx.strokeStyle = "white";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(sx - ps / 2, sy - ps / 2, ps, ps, 8);
        ctx.stroke();

        // Icon
        ctx.font = `${ps * 0.75}px serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const icon = pu.type === "textbook" ? "📖"
          : pu.type === "laptop" ? "💻"
          : pu.type === "energyDrink" ? "⚡"
          : pu.type === "calculator" ? "🧮" : "🎒";
        ctx.fillText(icon, sx, sy);
      }

      // Door
      {
        const { sx, sy } = worldToScreen(DOOR_X, DOOR_Y, camX, camY, cw, ch);
        const dw = DOOR_WIDTH * SCALE;
        const dh = DOOR_HEIGHT * SCALE;
        // Door frame
        ctx.fillStyle = "#5C3010";
        ctx.beginPath();
        ctx.roundRect(sx - dw / 2 - 5, sy - dh / 2 - 5, dw + 10, dh + 10, [10, 10, 0, 0]);
        ctx.fill();
        // Door body
        ctx.fillStyle = "#8B4513";
        ctx.beginPath();
        ctx.roundRect(sx - dw / 2, sy - dh / 2, dw, dh, [8, 8, 0, 0]);
        ctx.fill();
        // Panel
        ctx.fillStyle = "#A0522D";
        ctx.beginPath();
        ctx.roundRect(sx - dw / 2 + 6, sy - dh / 2 + 6, dw - 12, dh / 2 - 10, 4);
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(sx - dw / 2 + 6, sy + 6, dw - 12, dh / 2 - 14, 4);
        ctx.fill();
        // Knob
        ctx.fillStyle = "#FFD700";
        ctx.beginPath();
        ctx.arc(sx + dw / 2 - 14, sy + 5, 7, 0, Math.PI * 2);
        ctx.fill();
        // Label
        ctx.font = "bold 11px Arial";
        ctx.fillStyle = "#FFD700";
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.fillText("🏫 CLASSROOM", sx, sy - dh / 2 - 10);
      }

      // Player
      {
        const { sx, sy } = worldToScreen(s.pos.x, s.pos.y, camX, camY, cw, ch);
        const pw = PLAYER_WIDTH * SCALE;
        const ph = PLAYER_HEIGHT * SCALE;
        const f = s.playerFacing;

        ctx.save();
        ctx.translate(sx, sy);
        if (f === -1) ctx.scale(-1, 1);

        // Shadow
        ctx.fillStyle = "rgba(0,0,0,0.15)";
        ctx.beginPath();
        ctx.ellipse(0, ph / 2 + 3, pw / 2, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Backpack
        ctx.fillStyle = "#E8763A";
        drawRoundedRect(ctx, -pw / 2 - 11, -ph * 0.25, 12, ph * 0.55, 4, "#E8763A");
        ctx.strokeStyle = "#C45A1A";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-pw / 2 - 11, -ph * 0.25, 12, ph * 0.55);

        // Legs
        ctx.fillStyle = "#2C5282";
        const legAnim = s.onGround ? Math.sin(s.floatTime * 8) * 3 : 0;
        drawRoundedRect(ctx, -pw / 2 + 3, ph * 0.18, pw / 2 - 4, ph * 0.38, 4, "#2C5282");
        drawRoundedRect(ctx, 2, ph * 0.18 + legAnim, pw / 2 - 4, ph * 0.38, 4, "#2C5282");
        // Shoes
        ctx.fillStyle = "#111";
        drawRoundedRect(ctx, -pw / 2 + 2, ph * 0.5, pw / 2 - 2, 8, 3, "#111");
        drawRoundedRect(ctx, 2, ph * 0.5 - legAnim, pw / 2 + 4, 8, 3, "#333");

        // Body (shirt)
        ctx.fillStyle = "#4A90D9";
        drawRoundedRect(ctx, -pw / 2 + 2, -ph * 0.12, pw - 4, ph * 0.35, 5, "#4A90D9");
        // Shirt collar / stripe
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(-3, -ph * 0.12, 6, 14);

        // Head
        ctx.fillStyle = "#FDBCB4";
        drawRoundedRect(ctx, -pw / 2 + 5, -ph / 2, pw - 10, ph * 0.4, 8, "#FDBCB4");

        // Hair
        ctx.fillStyle = "#3A2000";
        drawRoundedRect(ctx, -pw / 2 + 4, -ph / 2, pw - 8, ph * 0.18, 7, "#3A2000");

        // Eyes
        ctx.fillStyle = "#222";
        ctx.beginPath();
        ctx.arc(pw / 2 - 18, -ph * 0.24, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "white";
        ctx.beginPath();
        ctx.arc(pw / 2 - 16, -ph * 0.26, 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#222";
        ctx.beginPath();
        ctx.arc(pw / 2 - 8, -ph * 0.24, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "white";
        ctx.beginPath();
        ctx.arc(pw / 2 - 6, -ph * 0.26, 2, 0, Math.PI * 2);
        ctx.fill();

        // Smile
        ctx.strokeStyle = "#AA4040";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(pw / 2 - 13, -ph * 0.14, 5, 0.2, Math.PI - 0.2);
        ctx.stroke();

        ctx.restore();
      }

      // Death flash
      if (s.dead) {
        ctx.fillStyle = "rgba(255,0,0,0.25)";
        ctx.fillRect(0, 0, cw, ch);
      }

      rafRef.current = requestAnimationFrame(drawScene);
    }

    lastTimeRef.current = performance.now();
    rafRef.current = requestAnimationFrame(drawScene);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", resize);
    };
  }, [onWin, onDie, showHint]);

  return (
    <div className="relative w-full h-full">
      <canvas
        ref={canvasRef}
        className="w-full h-full"
        style={{ display: "block" }}
      />
      <HUD lives={lives} powerups={collected} hint={hint} />
      {trollMsg && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 pointer-events-none">
          <div style={{
            background: "#CC2222",
            color: "white",
            fontSize: "24px",
            fontWeight: 900,
            padding: "16px 32px",
            borderRadius: "20px",
            border: "4px solid #FFD700",
            boxShadow: "0 8px 32px rgba(0,0,0,0.5)",
            textAlign: "center",
            fontFamily: "Arial Rounded MT Bold, Arial, sans-serif",
            animation: "bounce 0.4s ease",
          }}>
            😈 IT WAS A TRAP!<br />
            <span style={{ fontSize: "15px" }}>Not all textbooks can be trusted...</span>
          </div>
        </div>
      )}

      {/* Mobile controls */}
      <div className="absolute bottom-12 left-0 right-0 flex justify-between px-6 z-40 pointer-events-none"
        style={{ display: "none" }}>
      </div>
    </div>
  );
}
