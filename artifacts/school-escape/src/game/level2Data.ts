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

// Ground top surface y = -3.5
export const GROUND_TOP = -3.5;

export const staticPlatforms: PlatformData[] = [
  // Ground segments
  { id: "g1",  x: -5,  y: -4, width: 30, height: 1, isGround: true }, // left:-20 right:10
  { id: "g2",  x: 22,  y: -4, width: 12, height: 1, isGround: true }, // left:16  right:28
  { id: "g3",  x: 37,  y: -4, width: 18, height: 1, isGround: true }, // left:28  right:46
  { id: "g4",  x: 56,  y: -4, width: 8,  height: 1, isGround: true }, // left:52  right:60

  // Top platforms (y=1.5, top surface y=1.75)
  { id: "top1", x: 4,  y: 1.5, width: 8,  height: 0.5 }, // spans first gap zone
  { id: "top2", x: 18, y: 1.5, width: 10, height: 0.5 },
  { id: "top3", x: 42, y: 1.5, width: 8,  height: 0.5 }, // safe platform post-fake
  { id: "top4", x: 54, y: 1.5, width: 14, height: 0.5 }, // final platform with real door
];

// The trap floor that disappears (covers the first gap x=10 to x=16)
export const TRAP_FLOOR: PlatformData = {
  id: "trapFloor",
  x: 13,
  y: -4,
  width: 6,
  height: 1,
  isGround: true,
  isTrapFloor: true,
};

// The fake top platform (looks like textbook) — center x=32, width=6 → left:29 right:35
export const FAKE_TOP: PlatformData = {
  id: "fakeTop",
  x: 31,
  y: 1.5,
  width: 5,
  height: 0.5,
  isFake: true,
};

export const level2Powerups: PowerupData[] = [
  { id: "l2p1", x: -8,  y: 2.5, type: "backpack",    label: "Backpack",    color: "#E8763A" },
  { id: "l2p2", x: 5,   y: 3,   type: "labCoat",     label: "Lab Coat",    color: "#E8F4FF" },
  { id: "l2p3", x: 18,  y: 3,   type: "calculator",  label: "Calculator",  color: "#7EC8E3" },
  { id: "l2p4", x: 31,  y: 3,   type: "laptop",      label: "Laptop",      color: "#98FB98" },
  { id: "l2p5", x: 43,  y: 3,   type: "labCoat",     label: "Lab Coat",    color: "#E8F4FF" },
  { id: "l2p6", x: 52,  y: 3,   type: "energyDrink", label: "Energy Drink",color: "#FFD700" },
];

// Fake door position (on ground3)
export const FAKE_DOOR = { x: 43, y: -2.75, w: 1.5, h: 2.5 };
// Real door position (on top4 platform)
export const REAL_DOOR = { x: 59, y: 2.5, w: 1.5, h: 2.5 };

// Enemy wave spawn positions (world x)
export const WAVE1_SPAWN = [40, 44, 48];
export const WAVE2_SPAWN = [52, 56, 60];
export const ENEMY_SPEED = -4.5;
export const ENEMY_SPEED2 = -5.5;

// Triggers
export const TRAP_FLOOR_TRIGGER_X = 8;   // player x > this → trap floor crumbles
export const WAVE1_TRIGGER_X      = 17;  // player x > this → wave 1 spawns
