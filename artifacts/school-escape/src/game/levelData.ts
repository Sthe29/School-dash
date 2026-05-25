export interface PlatformData {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  isFake?: boolean;
  isGround?: boolean;
}

export interface PowerupData {
  id: string;
  x: number;
  y: number;
  type: "textbook" | "laptop" | "energyDrink" | "calculator" | "backpack";
  label: string;
  color: string;
}

export interface HazardData {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export const PLAYER_WIDTH = 0.7;
export const PLAYER_HEIGHT = 1.0;
export const GRAVITY = -18;
export const JUMP_FORCE = 9;
export const MOVE_SPEED = 5;

export const LEVEL_WIDTH = 70;
export const GROUND_Y_TOP = -3.5;

export const platforms: PlatformData[] = [
  // Main ground (with gap near door)
  { id: "ground1", x: -5, y: -4, width: 30, height: 1, isGround: true },
  { id: "ground2", x: 35, y: -4, width: 6, height: 1, isGround: true },

  // Elevated platforms
  { id: "plat1", x: -12, y: -2, width: 5, height: 0.5 },
  { id: "plat2", x: -5, y: -0.5, width: 4, height: 0.5 },
  { id: "plat3", x: 2, y: -2, width: 5, height: 0.5 },
  { id: "plat4", x: 9, y: -1, width: 4, height: 0.5 },
  { id: "plat5", x: 14, y: -2.5, width: 5, height: 0.5 },
  { id: "plat6", x: 21, y: -1.5, width: 4, height: 0.5 },
  { id: "plat7", x: 27, y: -2.5, width: 5, height: 0.5 },
  { id: "plat8", x: 33, y: -1.5, width: 4, height: 0.5 },

  // The fake platform (troll trap near door)
  { id: "fakePlat", x: 29.5, y: -3.5, width: 4.5, height: 0.5, isFake: true },
];

export const powerups: PowerupData[] = [
  {
    id: "pu1",
    x: -9.5,
    y: -0.5,
    type: "textbook",
    label: "Textbook",
    color: "#FF6B6B",
  },
  {
    id: "pu2",
    x: 4.5,
    y: 0.5,
    type: "energyDrink",
    label: "Energy Drink",
    color: "#FFD700",
  },
  {
    id: "pu3",
    x: 11,
    y: 0.5,
    type: "calculator",
    label: "Calculator",
    color: "#7EC8E3",
  },
  {
    id: "pu4",
    x: 23,
    y: 0,
    type: "laptop",
    label: "Laptop",
    color: "#98FB98",
  },
];

export const DOOR_X = 39.5;
export const DOOR_Y = -3;
export const DOOR_WIDTH = 1.5;
export const DOOR_HEIGHT = 2.5;

export const PLAYER_START_X = -17;
export const PLAYER_START_Y = -2.5;
