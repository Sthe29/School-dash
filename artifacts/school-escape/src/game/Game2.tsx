import { useEffect, useRef, useState, useCallback } from "react";
import {
  staticPlatforms, TRAP_FLOOR, FAKE_TOP,
  level2Powerups, FAKE_DOOR, REAL_DOOR,
  WAVE1_SPAWN, WAVE2_SPAWN, ENEMY_SPEED, ENEMY_SPEED2,
  TRAP_FLOOR_TRIGGER_X, WAVE1_TRIGGER_X,
  PLAYER_WIDTH, PLAYER_HEIGHT, GRAVITY, JUMP_FORCE, MOVE_SPEED,
  PLAYER_START_X, PLAYER_START_Y,
  type PlatformData, type PowerupData,
} from "./level2Data";
import HUD from "./HUD";

const SCALE = 60;

interface GameProps {
  soundOn: boolean;
  lives: number;
  onWin: () => void;
  onDie: () => void;
}

interface CollectedPowerup {
  id: string; type: PowerupData["type"]; label: string;
}

interface Enemy {
  id: number; x: number; y: number; vy: number; vx: number; alive: boolean;
}

function aabb(ax: number, ay: number, aw: number, ah: number,
              bx: number, by: number, bw: number, bh: number) {
  return ax - aw/2 < bx + bw/2 && ax + aw/2 > bx - bw/2 &&
         ay - ah/2 < by + bh/2 && ay + ah/2 > by - bh/2;
}

function drawRR(ctx: CanvasRenderingContext2D, x: number, y: number,
                w: number, h: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
}

function w2s(wx: number, wy: number, camX: number, cw: number, ch: number) {
  return { sx: (wx - camX) * SCALE + cw / 2, sy: ch / 2 - wy * SCALE };
}

export default function Game2({ lives, onWin, onDie }: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const rafRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);

  const [collected, setCollected] = useState<CollectedPowerup[]>([]);
  const [hint, setHint] = useState("Stage 2: Things are not what they seem…");
  const [overlay, setOverlay] = useState<{ msg: string; sub: string; color: string } | null>(null);
  const [shieldTimer, setShieldTimer] = useState(0);

  const showHint = useCallback((msg: string) => {
    setHint(msg);
    setTimeout(() => setHint(""), 3500);
  }, []);

  const showOverlay = useCallback((msg: string, sub: string, color: string, ms = 2500) => {
    setOverlay({ msg, sub, color });
    setTimeout(() => setOverlay(null), ms);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setHint(""), 4000);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => { keysRef.current.add(e.code); e.preventDefault(); };
    const up   = (e: KeyboardEvent) => keysRef.current.delete(e.code);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup",   up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;

    function resize() { canvas.width = canvas.offsetWidth; canvas.height = canvas.offsetHeight; }
    resize();
    window.addEventListener("resize", resize);

    // ── GAME STATE ──────────────────────────────────────────────────────────
    const s = {
      pos: { x: PLAYER_START_X, y: PLAYER_START_Y },
      vel: { x: 0, y: 0 },
      onGround: false, dead: false, won: false,
      jumpCooldown: 0, speedMult: 1, speedTimer: 0,
      playerFacing: 1 as 1 | -1,
      floatTime: 0,
      collected: new Set<string>(),

      // Trap floor (first gap that opens)
      trapFloorPhase: "solid" as "solid" | "crumbling" | "gone",
      trapFloorTimer: 0,
      trapFloorOpacity: 1,
      trapFloorY: -4,

      // Fake top book platform
      fakeTopPhase: "solid" as "solid" | "crumbling" | "gone",
      fakeTopTimer: 0,
      fakeTopOpacity: 1,

      // Enemies
      enemies: [] as Enemy[],
      enemyIdCounter: 0,
      wave1Triggered: false,
      wave2Triggered: false,

      // Fake door
      fakeDoorTriggered: false,
      fakeDoorFlash: 0,

      // Lab coat shield
      labCoatActive: false,
      labCoatTimer: 0,
      labCoatFlicker: 0,
    };

    const collectedListRef = { current: [] as CollectedPowerup[] };

    function getActivePlatforms(): PlatformData[] {
      const list: PlatformData[] = [...staticPlatforms];
      if (s.trapFloorPhase !== "gone") list.push(TRAP_FLOOR);
      if (s.fakeTopPhase !== "gone") list.push(FAKE_TOP);
      return list;
    }

    function resolveCollisions(
      pos: { x: number; y: number },
      vel: { x: number; y: number },
      onGroundRef: { v: boolean },
      plats: PlatformData[],
      isTrapFloor?: (id: string) => boolean
    ) {
      for (const plat of plats) {
        const py = plat.id === "trapFloor" ? s.trapFloorY
                 : plat.id === "fakeTop"   ? FAKE_TOP.y
                 : plat.y;

        const topY  = py + plat.height / 2;
        const botY  = py - plat.height / 2;
        const left  = plat.x - plat.width / 2;
        const right = plat.x + plat.width / 2;
        const pl    = pos.x - PLAYER_WIDTH / 2;
        const pr    = pos.x + PLAYER_WIDTH / 2;
        const pt    = pos.y + PLAYER_HEIGHT / 2;
        const pb    = pos.y - PLAYER_HEIGHT / 2;

        if (pr > left && pl < right && pb < topY && pt > botY) {
          const oB = topY - pb, oT = pt - botY, oL = pr - left, oR = right - pl;
          const mn = Math.min(oB, oT, oL, oR);
          if (mn === oB && vel.y <= 0) {
            pos.y = topY + PLAYER_HEIGHT / 2; vel.y = 0; onGroundRef.v = true;
            if (plat.id === "fakeTop" && s.fakeTopPhase === "solid") {
              s.fakeTopPhase = "crumbling"; s.fakeTopTimer = 0.55;
              showOverlay("😈 NOT AGAIN!", "Another fake book platform!", "#CC2222");
            }
            if (plat.id === "trapFloor" && s.trapFloorPhase === "crumbling") {
              /* already crumbling, it'll open */ }
          } else if (mn === oT && vel.y > 0) { pos.y = botY - PLAYER_HEIGHT / 2; vel.y = 0; }
          else if (mn === oL) { pos.x = left - PLAYER_WIDTH / 2; vel.x = 0; }
          else if (mn === oR) { pos.x = right + PLAYER_WIDTH / 2; vel.x = 0; }
        }
      }
    }

    function spawnWave(xPositions: number[], vx: number) {
      for (const x of xPositions) {
        s.enemies.push({ id: s.enemyIdCounter++, x, y: -2.5, vy: 0, vx, alive: true });
      }
    }

    function drawPlatform(ctx: CanvasRenderingContext2D, plat: PlatformData,
                          camX: number, cw: number, ch: number,
                          opacity = 1, overrideY?: number) {
      const py = overrideY !== undefined ? overrideY : plat.y;
      const { sx, sy } = w2s(plat.x, py, camX, cw, ch);
      const pw = plat.width * SCALE, ph = plat.height * SCALE;
      ctx.globalAlpha = opacity;

      if (plat.isFake) {
        // Book-platform trap (same as stage 1)
        const shaking = plat.id === "fakeTop" && s.fakeTopPhase === "crumbling"
          ? Math.sin(Date.now() / 40) * 4 : 0;
        const col = s.fakeTopPhase === "crumbling" ? "#CC4444" : "#FF8C42";
        drawRR(ctx, sx - pw/2 + shaking, sy - ph/2, pw, ph, 6, col);
        ctx.strokeStyle = "rgba(255,255,255,0.5)";
        ctx.lineWidth = 2;
        for (let i = 1; i < 4; i++) {
          ctx.beginPath();
          ctx.moveTo(sx - pw/2 + 8, sy - ph/2 + i*(ph/4));
          ctx.lineTo(sx + pw/2 - 8, sy - ph/2 + i*(ph/4));
          ctx.stroke();
        }
        ctx.font = `${SCALE * 0.5}px serif`;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillStyle = "white";
        ctx.fillText("📚", sx, sy);
      } else if (plat.isTrapFloor) {
        // Trap floor: looks like normal ground but cracks show when crumbling
        ctx.fillStyle = s.trapFloorPhase === "crumbling" ? "#7A5C3A" : "#7A5C3A";
        ctx.fillRect(sx - pw/2, sy - ph/2, pw, ph);
        ctx.fillStyle = s.trapFloorPhase === "crumbling" ? "#5DBB3E" : "#5DBB3E";
        ctx.fillRect(sx - pw/2, sy - ph/2, pw, 10);
        if (s.trapFloorPhase === "crumbling") {
          // Crack lines
          ctx.strokeStyle = "#111"; ctx.lineWidth = 2;
          for (let i = 0; i < 3; i++) {
            const cx = sx - pw/2 + (i + 0.5) * (pw / 3);
            ctx.beginPath(); ctx.moveTo(cx - 5, sy - ph/2); ctx.lineTo(cx + 5, sy + ph/2); ctx.stroke();
          }
        }
      } else if (plat.isGround) {
        ctx.fillStyle = "#7A5C3A"; ctx.fillRect(sx - pw/2, sy - ph/2, pw, ph);
        ctx.fillStyle = "#5DBB3E"; ctx.fillRect(sx - pw/2, sy - ph/2, pw, 10);
        ctx.fillStyle = "#70D050";
        for (let gi = 0; gi < Math.floor(plat.width * 3); gi++) {
          ctx.fillRect(sx - pw/2 + gi * (pw / Math.floor(plat.width * 3)) + 2, sy - ph/2, 3, 6);
        }
      } else {
        ctx.fillStyle = "#C8954E";
        ctx.beginPath(); ctx.roundRect(sx - pw/2, sy - ph/2, pw, ph, 5); ctx.fill();
        ctx.strokeStyle = "#A07040"; ctx.lineWidth = 1.5;
        for (let gi = 1; gi < Math.floor(plat.width * 2); gi++) {
          const gx = sx - pw/2 + gi * (pw / Math.floor(plat.width * 2));
          ctx.beginPath(); ctx.moveTo(gx, sy - ph/2 + 3); ctx.lineTo(gx, sy + ph/2 - 3); ctx.stroke();
        }
        ctx.fillStyle = "#E8A860"; ctx.fillRect(sx - pw/2 + 2, sy - ph/2, pw - 4, 5);
      }
      ctx.globalAlpha = 1;
    }

    function drawDoor(ctx: CanvasRenderingContext2D, dx: number, dy: number,
                      camX: number, cw: number, ch: number, label: string,
                      isFake = false, isRevealed = false) {
      const { sx, sy } = w2s(dx, dy, camX, cw, ch);
      const dw = 1.5 * SCALE, dh = 2.5 * SCALE;
      ctx.fillStyle = isRevealed ? "#880000" : (isFake ? "#8B4513" : "#1A6B37");
      ctx.beginPath(); ctx.roundRect(sx - dw/2 - 5, sy - dh/2 - 5, dw + 10, dh + 10, [10,10,0,0]); ctx.fill();
      ctx.fillStyle = isFake ? (isRevealed ? "#CC0000" : "#A0522D") : "#27AE60";
      ctx.beginPath(); ctx.roundRect(sx - dw/2, sy - dh/2, dw, dh, [8,8,0,0]); ctx.fill();
      ctx.fillStyle = isFake ? (isRevealed ? "#FF4444" : "#C06030") : "#52D68A";
      ctx.beginPath(); ctx.roundRect(sx - dw/2 + 6, sy - dh/2 + 6, dw - 12, dh/2 - 10, 4); ctx.fill();
      ctx.beginPath(); ctx.roundRect(sx - dw/2 + 6, sy + 6, dw - 12, dh/2 - 14, 4); ctx.fill();
      ctx.fillStyle = "#FFD700";
      ctx.beginPath(); ctx.arc(sx + dw/2 - 14, sy + 5, 7, 0, Math.PI * 2); ctx.fill();
      ctx.font = "bold 11px Arial"; ctx.fillStyle = "#FFD700";
      ctx.textAlign = "center"; ctx.textBaseline = "bottom";
      ctx.fillText(label, sx, sy - dh/2 - 10);
    }

    function drawEnemy(ctx: CanvasRenderingContext2D, enemy: Enemy,
                       camX: number, cw: number, ch: number, t: number) {
      const { sx, sy } = w2s(enemy.x, enemy.y, camX, cw, ch);
      const pw = PLAYER_WIDTH * SCALE, ph = PLAYER_HEIGHT * SCALE;
      ctx.save(); ctx.translate(sx, sy); ctx.scale(-1, 1); // face left (running toward player)

      // Legs animation
      const legAnim = Math.sin(t * 10 + enemy.id) * 4;
      drawRR(ctx, -pw/2 + 3, ph * 0.18, pw/2 - 4, ph * 0.38, 4, "#1A0000");
      drawRR(ctx, 2, ph * 0.18 + legAnim, pw/2 - 4, ph * 0.38, 4, "#1A0000");
      drawRR(ctx, -pw/2 + 2, ph * 0.5, pw/2 - 2, 8, 3, "#333");
      drawRR(ctx, 2, ph * 0.5 - legAnim, pw/2 + 4, 8, 3, "#111");

      // Body (red shirt)
      drawRR(ctx, -pw/2 + 2, -ph * 0.12, pw - 4, ph * 0.35, 5, "#CC2222");
      ctx.fillStyle = "#FF4444"; ctx.fillRect(-3, -ph * 0.12, 6, 14);

      // Head
      drawRR(ctx, -pw/2 + 5, -ph / 2, pw - 10, ph * 0.4, 8, "#FDBCB4");
      // Hair (different - spiky mean look)
      drawRR(ctx, -pw/2 + 4, -ph / 2, pw - 8, ph * 0.18, 7, "#111");

      // Angry eyes
      ctx.fillStyle = "#FF0000";
      ctx.beginPath(); ctx.arc(pw/2 - 18, -ph * 0.24, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#FF0000";
      ctx.beginPath(); ctx.arc(pw/2 - 8, -ph * 0.24, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "white";
      ctx.beginPath(); ctx.arc(pw/2 - 16, -ph * 0.26, 2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(pw/2 - 6, -ph * 0.26, 2, 0, Math.PI * 2); ctx.fill();

      // Angry brow
      ctx.strokeStyle = "#AA0000"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(pw/2 - 22, -ph * 0.33); ctx.lineTo(pw/2 - 12, -ph * 0.28); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(pw/2 - 12, -ph * 0.28); ctx.lineTo(pw/2 - 2, -ph * 0.33); ctx.stroke();

      ctx.restore();
    }

    function drawPlayerChar(ctx: CanvasRenderingContext2D,
                            px: number, py: number, camX: number,
                            cw: number, ch: number, facing: 1 | -1, t: number,
                            onGround: boolean, labCoatActive: boolean, labCoatFlicker: number) {
      const { sx, sy } = w2s(px, py, camX, cw, ch);
      const pw = PLAYER_WIDTH * SCALE, ph = PLAYER_HEIGHT * SCALE;

      // Shield glow aura (drawn BEHIND player)
      if (labCoatActive) {
        const lowTime = s.labCoatTimer < 3;
        const flickerVisible = !lowTime || Math.sin(labCoatFlicker * 18) > 0;
        if (flickerVisible) {
          const auraAlpha = 0.28 + Math.sin(labCoatFlicker * 6) * 0.12;
          const auraGrd = ctx.createRadialGradient(sx, sy, pw * 0.3, sx, sy, pw * 1.4);
          auraGrd.addColorStop(0, `rgba(100, 200, 255, ${auraAlpha})`);
          auraGrd.addColorStop(1, "rgba(100, 200, 255, 0)");
          ctx.fillStyle = auraGrd;
          ctx.beginPath(); ctx.arc(sx, sy, pw * 1.4, 0, Math.PI * 2); ctx.fill();

          ctx.strokeStyle = `rgba(150, 230, 255, ${0.6 + Math.sin(labCoatFlicker * 8) * 0.3})`;
          ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(sx, sy, pw * 0.9, 0, Math.PI * 2); ctx.stroke();
        }
      }

      ctx.save(); ctx.translate(sx, sy);
      if (facing === -1) ctx.scale(-1, 1);

      // Shadow
      ctx.fillStyle = "rgba(0,0,0,0.15)";
      ctx.beginPath(); ctx.ellipse(0, ph/2 + 3, pw/2, 5, 0, 0, Math.PI * 2); ctx.fill();

      // Backpack
      drawRR(ctx, -pw/2 - 11, -ph*0.25, 12, ph*0.55, 4, "#E8763A");

      // Legs
      const legAnim = onGround ? Math.sin(t * 8) * 3 : 0;
      drawRR(ctx, -pw/2 + 3, ph*0.18, pw/2 - 4, ph*0.38, 4, "#2C5282");
      drawRR(ctx, 2, ph*0.18 + legAnim, pw/2 - 4, ph*0.38, 4, "#2C5282");
      drawRR(ctx, -pw/2 + 2, ph*0.5, pw/2 - 2, 8, 3, "#111");
      drawRR(ctx, 2, ph*0.5 - legAnim, pw/2 + 4, 8, 3, "#333");

      // Shirt (blue, or white lab coat on top when shield active)
      drawRR(ctx, -pw/2 + 2, -ph*0.12, pw - 4, ph*0.35, 5, "#4A90D9");
      ctx.fillStyle = "#FFFFFF"; ctx.fillRect(-3, -ph*0.12, 6, 14);

      if (labCoatActive) {
        // Lab coat — white coat over the shirt, wider and longer
        drawRR(ctx, -pw/2, -ph*0.15, pw + 2, ph*0.42, 5, "rgba(235,245,255,0.95)");
        // Coat lapels
        ctx.fillStyle = "rgba(200,230,255,0.8)";
        ctx.beginPath(); ctx.moveTo(-4, -ph*0.15); ctx.lineTo(4, -ph*0.15); ctx.lineTo(8, ph*0.1); ctx.lineTo(0, ph*0.05); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-4, -ph*0.15); ctx.lineTo(-10, ph*0.1); ctx.lineTo(-2, ph*0.05); ctx.closePath(); ctx.fill();
        // Coat buttons
        ctx.fillStyle = "#7EC8E3";
        for (let i = 0; i < 3; i++) {
          ctx.beginPath(); ctx.arc(0, -ph*0.05 + i * (ph * 0.12), 2, 0, Math.PI * 2); ctx.fill();
        }
        // Coat pocket
        drawRR(ctx, pw/2 - 14, ph*0.1, 12, 9, 2, "rgba(200,225,245,0.9)");
      }

      // Head
      drawRR(ctx, -pw/2 + 5, -ph/2, pw - 10, ph*0.4, 8, "#FDBCB4");
      drawRR(ctx, -pw/2 + 4, -ph/2, pw - 8, ph*0.18, 7, "#3A2000");

      // Eyes
      ctx.fillStyle = "#222";
      ctx.beginPath(); ctx.arc(pw/2 - 18, -ph*0.24, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "white";
      ctx.beginPath(); ctx.arc(pw/2 - 16, -ph*0.26, 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#222";
      ctx.beginPath(); ctx.arc(pw/2 - 8, -ph*0.24, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "white";
      ctx.beginPath(); ctx.arc(pw/2 - 6, -ph*0.26, 2, 0, Math.PI * 2); ctx.fill();

      // Smile (confident grin when shielded)
      ctx.strokeStyle = labCoatActive ? "#1A8A1A" : "#AA4040";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(pw/2 - 13, -ph * (labCoatActive ? 0.18 : 0.14), 5,
              labCoatActive ? 0.1 : 0.2, Math.PI - (labCoatActive ? 0.1 : 0.2));
      ctx.stroke();

      ctx.restore();
    }

    // ── MAIN LOOP ────────────────────────────────────────────────────────────
    function tick(timestamp: number) {
      const dt = Math.min((timestamp - lastTimeRef.current) / 1000, 0.05);
      lastTimeRef.current = timestamp;
      s.floatTime += dt;

      const cw = canvas.width, ch = canvas.height;

      // ── PHYSICS ────────────────────────────────────────────────────────────
      if (!s.dead && !s.won) {
        const keys = keysRef.current;
        if (s.speedTimer > 0) { s.speedTimer -= dt; if (s.speedTimer <= 0) s.speedMult = 1; }

        // Lab coat shield countdown
        if (s.labCoatActive) {
          s.labCoatTimer -= dt;
          s.labCoatFlicker += dt;
          if (s.labCoatTimer <= 0) {
            s.labCoatActive = false;
            s.labCoatTimer = 0;
            showHint("🥼 Lab Coat wore off! Watch out for students!");
          }
          setShieldTimer(Math.ceil(s.labCoatTimer));
        }

        const isLeft  = keys.has("ArrowLeft")  || keys.has("KeyA");
        const isRight = keys.has("ArrowRight") || keys.has("KeyD");
        const isJump  = keys.has("Space") || keys.has("ArrowUp") || keys.has("KeyW");

        if (isLeft)       { s.vel.x = -MOVE_SPEED * s.speedMult; s.playerFacing = -1; }
        else if (isRight) { s.vel.x =  MOVE_SPEED * s.speedMult; s.playerFacing =  1; }
        else s.vel.x = 0;

        s.jumpCooldown -= dt;
        if (isJump && s.onGround && s.jumpCooldown <= 0) {
          s.vel.y = JUMP_FORCE; s.onGround = false; s.jumpCooldown = 0.15;
        }
        s.vel.y += GRAVITY * dt;
        s.pos.x += s.vel.x * dt;
        s.pos.y += s.vel.y * dt;
        if (s.pos.x < PLAYER_START_X) { s.pos.x = PLAYER_START_X; s.vel.x = 0; }

        // Trap floor trigger
        if (s.trapFloorPhase === "solid" && s.pos.x > TRAP_FLOOR_TRIGGER_X) {
          s.trapFloorPhase = "crumbling"; s.trapFloorTimer = 0.8;
          showOverlay("⚠️ THE FLOOR!", "Something's wrong…", "#FF8C00", 2000);
        }
        if (s.trapFloorPhase === "crumbling") {
          s.trapFloorTimer -= dt;
          s.trapFloorOpacity = Math.max(0, s.trapFloorTimer / 0.8);
          if (s.trapFloorTimer <= 0) { s.trapFloorPhase = "gone"; }
        }

        // Fake top platform crumbling
        if (s.fakeTopPhase === "crumbling") {
          s.fakeTopTimer -= dt;
          s.fakeTopOpacity = Math.max(0, s.fakeTopTimer / 0.55);
          if (s.fakeTopTimer <= 0) { s.fakeTopPhase = "gone"; }
        }

        // Wave 1 trigger
        if (!s.wave1Triggered && s.pos.x > WAVE1_TRIGGER_X) {
          s.wave1Triggered = true;
          spawnWave(WAVE1_SPAWN, ENEMY_SPEED);
          showHint("🏃 RED STUDENTS INCOMING! Jump over or go UP!");
        }

        // Wave 2 trigger (after fake door)
        if (!s.wave2Triggered && s.fakeDoorTriggered) {
          s.wave2Triggered = true;
          spawnWave(WAVE2_SPAWN, ENEMY_SPEED2);
          showHint("🚨 MORE STUDENTS! The REAL door is UP TOP!");
        }

        // Collisions
        const ogRef = { v: false };
        resolveCollisions(s.pos, s.vel, ogRef, getActivePlatforms());
        s.onGround = ogRef.v;

        // Fake door check
        if (!s.fakeDoorTriggered &&
            aabb(s.pos.x, s.pos.y, PLAYER_WIDTH, PLAYER_HEIGHT,
                 FAKE_DOOR.x, FAKE_DOOR.y, FAKE_DOOR.w, FAKE_DOOR.h)) {
          s.fakeDoorTriggered = true;
          s.fakeDoorFlash = 1;
          showOverlay("🚨 PSYCH! THAT'S FAKE!", "The real door is UP TOP! Escape the students!", "#CC0000", 3000);
        }
        if (s.fakeDoorFlash > 0) s.fakeDoorFlash = Math.max(0, s.fakeDoorFlash - dt * 3);

        // Enemy physics + collision
        for (const en of s.enemies) {
          if (!en.alive) continue;
          en.vy += GRAVITY * dt;
          en.x += en.vx * dt;
          en.y += en.vy * dt;

          // Enemy floor collision (only static ground platforms)
          const enGnd = { v: false };
          const enPos = { x: en.x, y: en.y };
          const enVel = { x: en.vx, y: en.vy };
          resolveCollisions(enPos, enVel, enGnd, staticPlatforms);
          en.x = enPos.x; en.y = enPos.y; en.vy = enVel.y;

          // Remove enemies that fall off
          if (en.y < -10) en.alive = false;
          // Remove enemies that run off the left edge
          if (en.x < PLAYER_START_X - 3) en.alive = false;

          // Enemy hits player
          if (en.alive && aabb(s.pos.x, s.pos.y, PLAYER_WIDTH * 0.8, PLAYER_HEIGHT * 0.8,
                               en.x, en.y, PLAYER_WIDTH, PLAYER_HEIGHT)) {
            if (s.labCoatActive) {
              // Shield absorbs the hit — bounce enemy away
              en.vx = Math.abs(en.vx) * 0.8; // send enemy back
              en.vy = 4;
            } else if (!s.dead) {
              s.dead = true;
              setTimeout(onDie, 600);
            }
          }
        }

        // Powerup collection
        for (const pu of level2Powerups) {
          if (s.collected.has(pu.id)) continue;
          if (aabb(s.pos.x, s.pos.y, PLAYER_WIDTH, PLAYER_HEIGHT, pu.x, pu.y, 0.9, 0.9)) {
            s.collected.add(pu.id);
            const entry: CollectedPowerup = { id: pu.id, type: pu.type, label: pu.label };
            collectedListRef.current = [...collectedListRef.current, entry];
            setCollected([...collectedListRef.current]);
            if (pu.type === "energyDrink") {
              s.speedMult = 1.8; s.speedTimer = 5;
              showHint("⚡ Speed boost! GO GO GO!");
            } else if (pu.type === "labCoat") {
              s.labCoatActive = true;
              s.labCoatTimer = 9;
              s.labCoatFlicker = 0;
              setShieldTimer(9);
              showOverlay("🥼 LAB COAT EQUIPPED!", "You can walk through students safely for 9 seconds!", "#1A5276", 2500);
            } else if (pu.type === "calculator") {
              showHint("🧮 Calculator! Keep counting your steps!");
            } else if (pu.type === "laptop") {
              showHint("💻 Laptop collected! Eyes open!");
            } else if (pu.type === "backpack") {
              showHint("🎒 Backpack on! You feel prepared!");
            }
          }
        }

        // Win
        if (aabb(s.pos.x, s.pos.y, PLAYER_WIDTH, PLAYER_HEIGHT,
                 REAL_DOOR.x, REAL_DOOR.y, REAL_DOOR.w, REAL_DOOR.h) && !s.won) {
          s.won = true;
          setTimeout(onWin, 400);
        }

        // Death (fall)
        if (s.pos.y < -10 && !s.dead) { s.dead = true; setTimeout(onDie, 500); }
      }

      // ── CAMERA ────────────────────────────────────────────────────────────
      const camX = Math.max(PLAYER_START_X, Math.min(s.pos.x, 55));
      const camY = 0;

      // ── DRAW ──────────────────────────────────────────────────────────────
      // Sky (slightly darker orange tint for stage 2 — more dramatic)
      const skyGrd = ctx.createLinearGradient(0, 0, 0, ch);
      skyGrd.addColorStop(0, "#5A8BBB");
      skyGrd.addColorStop(1, "#A0C8E8");
      ctx.fillStyle = skyGrd; ctx.fillRect(0, 0, cw, ch);

      // Clouds (fewer, darker — ominous)
      for (const [wx, wy] of [[-10,6],[3,7],[18,5.5],[34,6.5],[48,5],[62,6]]) {
        const { sx, sy } = w2s(wx, wy, camX, cw, ch);
        ctx.globalAlpha = 0.75; ctx.fillStyle = "#D0D8E8";
        ctx.beginPath(); ctx.ellipse(sx, sy, 55, 25, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(sx + 38, sy + 7, 36, 20, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(sx - 32, sy + 7, 30, 18, 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Background school building
      {
        const { sx, sy } = w2s(62, 2, camX, cw, ch);
        ctx.fillStyle = "#D8C5A0"; ctx.fillRect(sx-80, sy-70, 160, 100);
        ctx.fillStyle = "#AA3333";
        ctx.beginPath(); ctx.moveTo(sx-90, sy-70); ctx.lineTo(sx, sy-110); ctx.lineTo(sx+90, sy-70); ctx.closePath(); ctx.fill();
        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = "#7AB"; ctx.fillRect(sx-55+i*45, sy-55, 28, 32);
        }
        ctx.fillStyle = "#5B2008"; ctx.beginPath(); ctx.roundRect(sx-18, sy-22, 36, 52, [6,6,0,0]); ctx.fill();
      }

      // Platforms
      for (const plat of staticPlatforms) drawPlatform(ctx, plat, camX, cw, ch);
      if (s.trapFloorPhase !== "gone") drawPlatform(ctx, TRAP_FLOOR, camX, cw, ch, s.trapFloorOpacity);
      if (s.fakeTopPhase !== "gone") drawPlatform(ctx, FAKE_TOP, camX, cw, ch, s.fakeTopOpacity, FAKE_TOP.y);

      // Powerups
      for (const pu of level2Powerups) {
        if (s.collected.has(pu.id)) continue;
        const bob = Math.sin(s.floatTime * 2.5 + pu.x) * 0.15;
        const { sx, sy } = w2s(pu.x, pu.y + bob, camX, cw, ch);
        const ps = SCALE * 0.72;
        const grd = ctx.createRadialGradient(sx, sy, 2, sx, sy, ps);
        grd.addColorStop(0, pu.color + "99"); grd.addColorStop(1, "transparent");
        ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(sx, sy, ps, 0, Math.PI*2); ctx.fill();
        drawRR(ctx, sx-ps/2, sy-ps/2, ps, ps, 8, pu.color);
        ctx.strokeStyle = "white"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(sx-ps/2, sy-ps/2, ps, ps, 8); ctx.stroke();
        ctx.font = `${ps * 0.75}px serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        const icon = pu.type === "labCoat" ? "🥼"
          : pu.type === "backpack"    ? "🎒"
          : pu.type === "calculator"  ? "🧮"
          : pu.type === "laptop"      ? "💻"
          : "⚡";
        ctx.fillText(icon, sx, sy);
      }

      // Fake door (red if revealed, normal brown if not)
      drawDoor(ctx, FAKE_DOOR.x, FAKE_DOOR.y, camX, cw, ch,
        s.fakeDoorTriggered ? "❌ FAKE!" : "🏫 CLASSROOM",
        true, s.fakeDoorTriggered);

      // Real door (bright green — reward!)
      drawDoor(ctx, REAL_DOOR.x, REAL_DOOR.y, camX, cw, ch, "✅ REAL DOOR!", false, false);

      // Enemies
      for (const en of s.enemies) {
        if (!en.alive) continue;
        drawEnemy(ctx, en, camX, cw, ch, s.floatTime);
      }

      // Player
      drawPlayerChar(ctx, s.pos.x, s.pos.y, camX, cw, ch, s.playerFacing, s.floatTime, s.onGround, s.labCoatActive, s.labCoatFlicker);

      // Fake door flash overlay
      if (s.fakeDoorFlash > 0) {
        ctx.fillStyle = `rgba(200,0,0,${s.fakeDoorFlash * 0.35})`;
        ctx.fillRect(0, 0, cw, ch);
      }

      // Stage 2 hint label — just above the elevated platforms (y=-2, top=-1.75)
      // Draw it 1.5 units above the platform top = world y = -0.25
      const { sx: sx2, sy: sy2 } = w2s(s.pos.x, -0.1, camX, cw, ch);
      ctx.font = "bold 12px Arial"; ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.textAlign = "center"; ctx.fillText("⬆ JUMP UP FOR SAFETY — REAL DOOR IS UP AHEAD", sx2, sy2);

      if (s.dead) {
        ctx.fillStyle = "rgba(255,0,0,0.25)"; ctx.fillRect(0, 0, cw, ch);
      }

      rafRef.current = requestAnimationFrame(tick);
    }

    lastTimeRef.current = performance.now();
    rafRef.current = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(rafRef.current); window.removeEventListener("resize", resize); };
  }, [onWin, onDie, showHint, showOverlay]);

  return (
    <div className="relative w-full h-full">
      <canvas ref={canvasRef} className="w-full h-full" style={{ display: "block" }} />
      <HUD lives={lives} powerups={collected} hint={hint} />

      {/* Stage label */}
      <div className="absolute top-10 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
        <div style={{
          background: "rgba(0,0,0,0.6)", color: "#FFD700",
          padding: "3px 16px", borderRadius: "20px",
          fontSize: "13px", fontWeight: "bold",
          fontFamily: "Arial Rounded MT Bold, Arial, sans-serif",
        }}>🏫 Stage 2 — The Escape</div>
      </div>

      {/* Lab Coat shield timer badge */}
      {shieldTimer > 0 && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 z-40 pointer-events-none">
          <div style={{
            background: shieldTimer <= 3
              ? `rgba(200,50,50,${0.6 + Math.sin(Date.now() / 150) * 0.4})`
              : "rgba(20, 80, 160, 0.88)",
            color: "white",
            padding: "5px 18px",
            borderRadius: "20px",
            fontSize: "14px",
            fontWeight: 900,
            fontFamily: "Arial Rounded MT Bold, Arial, sans-serif",
            border: `2px solid ${shieldTimer <= 3 ? "#FF8888" : "#7EC8E3"}`,
            boxShadow: `0 0 12px ${shieldTimer <= 3 ? "rgba(255,80,80,0.6)" : "rgba(100,200,255,0.5)"}`,
            display: "flex",
            alignItems: "center",
            gap: "6px",
            transition: "background 0.2s",
          }}>
            <span style={{ fontSize: "16px" }}>🥼</span>
            <span>SHIELD</span>
            <span style={{
              background: "rgba(255,255,255,0.2)",
              borderRadius: "10px",
              padding: "1px 8px",
              minWidth: "28px",
              textAlign: "center",
              fontSize: "15px",
            }}>{shieldTimer}s</span>
          </div>
        </div>
      )}

      {/* Dramatic overlay messages */}
      {overlay && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 pointer-events-none">
          <div style={{
            background: overlay.color, color: "white",
            fontSize: "26px", fontWeight: 900,
            padding: "18px 36px", borderRadius: "20px",
            border: "4px solid #FFD700",
            boxShadow: "0 8px 32px rgba(0,0,0,0.6)",
            textAlign: "center",
            fontFamily: "Arial Rounded MT Bold, Arial, sans-serif",
          }}>
            {overlay.msg}<br />
            <span style={{ fontSize: "14px", fontWeight: 700 }}>{overlay.sub}</span>
          </div>
        </div>
      )}
    </div>
  );
}
