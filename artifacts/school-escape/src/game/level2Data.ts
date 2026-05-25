export interface PlatformData {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  isFake?: boolean;
  isGround?: boolean;
  isTrapFloor?: boolean;
}

export interface PowerupData {
  id: string;
  x: number;
  y: number;
  type: "textbook" | "laptop" | "energyDrink" | "calculator" | "backpack" | "labCoat";
  label: string;
  color: string;
}

export const PLAYER_START_X = -17;
export const PLAYER_START_Y = -2.5;
export const PLAYER_WIDTH = 0.7;
export const PLAYER_HEIGHT = 1.0;
export const GRAVITY = -18;
export const JUMP_FORCE = 9;
export const MOVE_SPEED = 5;

// With JUMP_FORCE=9, GRAVITY=-18:
// Max jump height = 9²/(2×18) = 2.25 units above current center
// Jump time (air) = 2×9/18 = 1.0 second
// Max horizontal distance during jump = 5 × 1.0 = 5 units
//
// Ground top = -3.5, player center on ground = -3.0
// From ground, player center at apex = -3.0 + 2.25 = -0.75
// → Platforms must have top ≤ -1.25 to be reachable from ground
// (player bottom at apex = -0.75 - 0.5 = -1.25 — just touching a platform at top=-1.25)
//
// SAFE: top platforms at y=-2 (top=-1.75), jump from ground = 1.75 units ✓ Easy
// TIGHT: top platforms at y=-1.5 (top=-1.25), jump = 2.25 units ✓ Barely (max)
//
// Gap width MUST be < 5 units to be jumpable from a running approach

// ─── GROUND SEGMENTS ───────────────────────────────────────────────────────
// g1: left=-20, right=10  (solid start zone)
// [TRAP GAP: x=10 to x=13.5 — 3.5-unit gap, easily jumpable at speed 5]
// g2: left=13.5, right=28
// g3: left=28, right=46
// [NATURAL GAP: x=46 to x=49.5 — 3.5 units, jumpable]
// g4: left=49.5, right=60

export const staticPlatforms: PlatformData[] = [
  { id: "g1", x: -5,   y: -4, width: 30,  height: 1, isGround: true }, // left:-20 right:10
  { id: "g2", x: 20.75,y: -4, width: 14.5,height: 1, isGround: true }, // left:13.5 right:28
  { id: "g3", x: 37,   y: -4, width: 18,  height: 1, isGround: true }, // left:28  right:46
  { id: "g4", x: 54.75,y: -4, width: 10.5,height: 1, isGround: true }, // left:49.5 right:60

  // Elevated platforms — y=-2.0, top=-1.75 — REACHABLE from ground (need only 1.75-unit jump)
  { id: "ep1", x: 4,    y: -2, width: 8,  height: 0.5 }, // left:0  right:8  (spans trap gap)
  { id: "ep2", x: 18,   y: -2, width: 7,  height: 0.5 }, // left:14.5 right:21.5
  { id: "ep3", x: 34,   y: -2, width: 7,  height: 0.5 }, // left:30.5 right:37.5
  { id: "ep4", x: 48,   y: -2, width: 8,  height: 0.5 }, // left:44 right:52  (spans second gap)
  { id: "ep5", x: 56,   y: -2, width: 8,  height: 0.5 }, // left:52 right:60  (real door here)
];

// Trap floor covers the first gap (x=10 to x=13.5, center=11.75, width=3.5)
export const TRAP_FLOOR: PlatformData = {
  id: "trapFloor",
  x: 11.75,
  y: -4,
  width: 3.5,
  height: 1,
  isGround: true,
  isTrapFloor: true,
};

// Fake textbook platform — on ep3, same y=-2, placed between ep3 and ep4
// center x=28, left=25, right=31 — on the elevated line
export const FAKE_TOP: PlatformData = {
  id: "fakeTop",
  x: 28,
  y: -2,
  width: 5,
  height: 0.5,
  isFake: true,
};

// Doors
// Fake door: on ground3 surface (top=-3.5), center y = -3.5 + 1.25 = -2.25
export const FAKE_DOOR = { x: 43, y: -2.25, w: 1.5, h: 2.5 };
// Real door: on ep5 (top=-1.75), center y = -1.75 + 1.25 = -0.5
export const REAL_DOOR = { x: 58, y: -0.5, w: 1.5, h: 2.5 };

// Powerups — all floating above the elevated platforms at y=-0.5
// (just above ep platforms, easy to see and collect)
export const level2Powerups: PowerupData[] = [
  { id: "l2p1", x: -8,  y: -0.5, type: "backpack",    label: "Backpack",    color: "#E8763A" },
  { id: "l2p2", x: 4,   y: -0.0, type: "labCoat",     label: "Lab Coat",    color: "#E8F4FF" },
  { id: "l2p3", x: 18,  y: -0.0, type: "calculator",  label: "Calculator",  color: "#7EC8E3" },
  { id: "l2p4", x: 34,  y: -0.0, type: "laptop",      label: "Laptop",      color: "#98FB98" },
  { id: "l2p5", x: 46,  y: -0.0, type: "labCoat",     label: "Lab Coat",    color: "#E8F4FF" },
  { id: "l2p6", x: 56,  y: -0.0, type: "energyDrink", label: "Energy Drink",color: "#FFD700" },
];

// Enemy waves — SLOWER speeds, FEWER enemies, more space between them
export const WAVE1_SPAWN = [34, 39];          // 2 enemies
export const WAVE2_SPAWN = [52, 57];          // 2 enemies (post fake-door)
export const ENEMY_SPEED  = -3.0;            // was -4.5
export const ENEMY_SPEED2 = -3.5;            // was -5.5

// Trigger thresholds
export const TRAP_FLOOR_TRIGGER_X = 7;       // player x > 7 → trap floor crumbles
export const WAVE1_TRIGGER_X      = 16;      // player x > 16 → wave 1 spawns
