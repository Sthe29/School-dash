import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { KeyboardControls, useKeyboardControls, OrthographicCamera, Html } from "@react-three/drei";
import { useRef, useState, useEffect, useCallback } from "react";
import * as THREE from "three";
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
  GROUND_Y_TOP,
  type PlatformData,
  type PowerupData,
} from "./levelData";
import HUD from "./HUD";

enum Controls {
  left = "left",
  right = "right",
  jump = "jump",
}

const keyMap = [
  { name: Controls.left, keys: ["ArrowLeft", "KeyA"] },
  { name: Controls.right, keys: ["ArrowRight", "KeyD"] },
  { name: Controls.jump, keys: ["Space", "ArrowUp", "KeyW"] },
];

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

function aabbOverlap(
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

interface FakePlatState {
  falling: boolean;
  fallY: number;
  triggered: boolean;
  opacity: number;
}

function GameScene({
  onWin,
  onDie,
  onPowerupCollect,
  onFakeTriggered,
  collected,
  fakePlatState,
  setFakePlatState,
}: {
  onWin: () => void;
  onDie: () => void;
  onPowerupCollect: (pu: CollectedPowerup) => void;
  onFakeTriggered: () => void;
  collected: Set<string>;
  fakePlatState: FakePlatState;
  setFakePlatState: React.Dispatch<React.SetStateAction<FakePlatState>>;
}) {
  const [, getKeys] = useKeyboardControls<Controls>();
  const { camera } = useThree();

  const posRef = useRef({ x: PLAYER_START_X, y: PLAYER_START_Y });
  const velRef = useRef({ x: 0, y: 0 });
  const onGroundRef = useRef(false);
  const deadRef = useRef(false);
  const wonRef = useRef(false);
  const jumpCooldown = useRef(0);
  const speedMult = useRef(1);
  const speedTimer = useRef(0);
  const playerMeshRef = useRef<THREE.Mesh>(null);
  const fakeMeshRef = useRef<THREE.Mesh>(null);
  const collectedRef = useRef(new Set<string>());

  useEffect(() => {
    collectedRef.current = collected;
  }, [collected]);

  useFrame((_, delta) => {
    if (deadRef.current || wonRef.current) return;

    const keys = getKeys();
    const pos = posRef.current;
    const vel = velRef.current;

    // Speed powerup timer
    if (speedTimer.current > 0) {
      speedTimer.current -= delta;
      if (speedTimer.current <= 0) speedMult.current = 1;
    }

    // Horizontal movement
    if (keys.left) vel.x = -MOVE_SPEED * speedMult.current;
    else if (keys.right) vel.x = MOVE_SPEED * speedMult.current;
    else vel.x = 0;

    // Jump
    jumpCooldown.current -= delta;
    if (keys.jump && onGroundRef.current && jumpCooldown.current <= 0) {
      vel.y = JUMP_FORCE;
      onGroundRef.current = false;
      jumpCooldown.current = 0.15;
    }

    // Gravity
    vel.y += GRAVITY * delta;

    // Integrate position
    pos.x += vel.x * delta;
    pos.y += vel.y * delta;

    // Clamp left boundary
    if (pos.x < PLAYER_START_X) {
      pos.x = PLAYER_START_X;
      vel.x = 0;
    }

    // Resolve platform collisions
    onGroundRef.current = false;

    const activePlatforms = platforms.filter((p) => {
      if (p.isFake) {
        if (fakePlatState.falling) return false;
        return true;
      }
      return true;
    });

    for (const plat of activePlatforms) {
      const platTopY = plat.y + plat.height / 2;
      const platBotY = plat.y - plat.height / 2;
      const platLeft = plat.x - plat.width / 2;
      const platRight = plat.x + plat.width / 2;

      const playerLeft = pos.x - PLAYER_WIDTH / 2;
      const playerRight = pos.x + PLAYER_WIDTH / 2;
      const playerTop = pos.y + PLAYER_HEIGHT / 2;
      const playerBot = pos.y - PLAYER_HEIGHT / 2;

      if (
        playerRight > platLeft &&
        playerLeft < platRight &&
        playerBot < platTopY &&
        playerTop > platBotY
      ) {
        const overlapBottom = platTopY - playerBot;
        const overlapTop = playerTop - platBotY;
        const overlapLeft = playerRight - platLeft;
        const overlapRight = platRight - playerLeft;

        const minOverlap = Math.min(overlapBottom, overlapTop, overlapLeft, overlapRight);

        if (minOverlap === overlapBottom && vel.y <= 0) {
          pos.y = platTopY + PLAYER_HEIGHT / 2;
          vel.y = 0;
          onGroundRef.current = true;

          // Trigger fake platform
          if (plat.isFake && !fakePlatState.triggered && !fakePlatState.falling) {
            setFakePlatState((s) => ({ ...s, triggered: true }));
            onFakeTriggered();
            setTimeout(() => {
              setFakePlatState((s) => ({ ...s, falling: true, fallY: plat.y }));
            }, 600);
          }
        } else if (minOverlap === overlapTop && vel.y > 0) {
          pos.y = platBotY - PLAYER_HEIGHT / 2;
          vel.y = 0;
        } else if (minOverlap === overlapLeft) {
          pos.x = platLeft - PLAYER_WIDTH / 2;
          vel.x = 0;
        } else if (minOverlap === overlapRight) {
          pos.x = platRight + PLAYER_WIDTH / 2;
          vel.x = 0;
        }
      }
    }

    // Fall to death
    if (pos.y < -8) {
      if (!deadRef.current) {
        deadRef.current = true;
        setTimeout(onDie, 500);
      }
    }

    // Collect powerups
    for (const pu of powerups) {
      if (collectedRef.current.has(pu.id)) continue;
      if (
        aabbOverlap(pos.x, pos.y, PLAYER_WIDTH, PLAYER_HEIGHT, pu.x, pu.y, 0.9, 0.9)
      ) {
        onPowerupCollect({ id: pu.id, type: pu.type, label: pu.label });
        if (pu.type === "energyDrink") {
          speedMult.current = 1.8;
          speedTimer.current = 5;
        }
      }
    }

    // Win condition - reach door
    if (
      aabbOverlap(pos.x, pos.y, PLAYER_WIDTH, PLAYER_HEIGHT, DOOR_X, DOOR_Y, DOOR_WIDTH, DOOR_HEIGHT)
    ) {
      if (!wonRef.current) {
        wonRef.current = true;
        setTimeout(onWin, 300);
      }
    }

    // Update mesh
    if (playerMeshRef.current) {
      playerMeshRef.current.position.x = pos.x;
      playerMeshRef.current.position.y = pos.y;
    }

    // Camera follow
    const targetCamX = Math.max(0, Math.min(pos.x, 38));
    camera.position.x += (targetCamX - camera.position.x) * 0.08;
  });

  return (
    <>
      {/* Sky background */}
      <mesh position={[20, 0, -5]}>
        <planeGeometry args={[100, 30]} />
        <meshBasicMaterial color="#87CEEB" />
      </mesh>

      {/* Clouds */}
      {[[-5, 3], [8, 5], [20, 4], [33, 6]].map(([cx, cy], i) => (
        <group key={i} position={[cx, cy, -4]}>
          <mesh position={[0, 0, 0]}>
            <sphereGeometry args={[1.2, 8, 8]} />
            <meshBasicMaterial color="white" />
          </mesh>
          <mesh position={[1.2, -0.2, 0]}>
            <sphereGeometry args={[0.9, 8, 8]} />
            <meshBasicMaterial color="white" />
          </mesh>
          <mesh position={[-1.0, -0.2, 0]}>
            <sphereGeometry args={[0.8, 8, 8]} />
            <meshBasicMaterial color="white" />
          </mesh>
        </group>
      ))}

      {/* Ground & platforms */}
      {platforms.map((plat) => {
        if (plat.isFake) {
          const yPos = fakePlatState.falling
            ? fakePlatState.fallY - (fakePlatState.falling ? 0.5 : 0)
            : plat.y;
          return (
            <group key={plat.id} position={[plat.x, yPos, 0]}>
              <mesh ref={fakeMeshRef}>
                <boxGeometry args={[plat.width, plat.height, 1]} />
                <meshStandardMaterial
                  color={fakePlatState.triggered ? "#CC4444" : "#FF8C42"}
                  opacity={fakePlatState.falling ? 0.3 : 1}
                  transparent
                />
              </mesh>
              {/* Fake indicator - looks like a normal textbook platform */}
              <Html center distanceFactor={8} position={[0, 0.5, 0]}>
                <div style={{
                  fontSize: "18px",
                  userSelect: "none",
                  filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.5))"
                }}>📚</div>
              </Html>
            </group>
          );
        }

        return (
          <group key={plat.id} position={[plat.x, plat.y, 0]}>
            <mesh>
              <boxGeometry args={[plat.width, plat.height, 1]} />
              <meshStandardMaterial
                color={plat.isGround ? "#5D8C3E" : "#A0784E"}
              />
            </mesh>
            {/* Top grass strip for ground */}
            {plat.isGround && (
              <mesh position={[0, 0.3, 0.1]}>
                <boxGeometry args={[plat.width, 0.2, 0.8]} />
                <meshStandardMaterial color="#6DC24B" />
              </mesh>
            )}
          </group>
        );
      })}

      {/* Powerups */}
      {powerups.map((pu) => {
        if (collected.has(pu.id)) return null;
        return (
          <group key={pu.id} position={[pu.x, pu.y, 0]}>
            <mesh>
              <boxGeometry args={[0.9, 0.9, 0.9]} />
              <meshStandardMaterial color={pu.color} emissive={pu.color} emissiveIntensity={0.3} />
            </mesh>
            <Html center distanceFactor={8} position={[0, 0, 0]}>
              <div style={{
                fontSize: "20px",
                userSelect: "none",
                animation: "float 2s ease-in-out infinite"
              }}>
                {pu.type === "textbook" ? "📖" :
                 pu.type === "laptop" ? "💻" :
                 pu.type === "energyDrink" ? "⚡" :
                 pu.type === "calculator" ? "🧮" : "🎒"}
              </div>
            </Html>
          </group>
        );
      })}

      {/* Door */}
      <group position={[DOOR_X, DOOR_Y, 0]}>
        <mesh>
          <boxGeometry args={[DOOR_WIDTH, DOOR_HEIGHT, 0.5]} />
          <meshStandardMaterial color="#8B4513" />
        </mesh>
        <mesh position={[0, 0, 0.3]}>
          <boxGeometry args={[DOOR_WIDTH - 0.2, DOOR_HEIGHT - 0.2, 0.2]} />
          <meshStandardMaterial color="#A0522D" />
        </mesh>
        {/* Door handle */}
        <mesh position={[0.4, 0, 0.5]}>
          <sphereGeometry args={[0.15, 8, 8]} />
          <meshStandardMaterial color="#FFD700" />
        </mesh>
        <Html center distanceFactor={8} position={[0, 1.6, 0]}>
          <div style={{
            background: "rgba(0,0,0,0.7)",
            color: "#FFD700",
            padding: "2px 8px",
            borderRadius: "8px",
            fontSize: "11px",
            fontWeight: "bold",
            whiteSpace: "nowrap",
            fontFamily: "Arial Rounded MT Bold, Arial, sans-serif"
          }}>🏫 CLASSROOM</div>
        </Html>
      </group>

      {/* Player */}
      <group ref={playerMeshRef} position={[PLAYER_START_X, PLAYER_START_Y, 0]}>
        {/* Body */}
        <mesh position={[0, -0.1, 0]}>
          <boxGeometry args={[PLAYER_WIDTH, 0.6, 0.6]} />
          <meshStandardMaterial color="#4A90D9" />
        </mesh>
        {/* Head */}
        <mesh position={[0, 0.45, 0]}>
          <boxGeometry args={[0.5, 0.5, 0.5]} />
          <meshStandardMaterial color="#FDBCB4" />
        </mesh>
        {/* Eyes */}
        <mesh position={[0.12, 0.5, 0.26]}>
          <boxGeometry args={[0.1, 0.1, 0.05]} />
          <meshStandardMaterial color="#222" />
        </mesh>
        <mesh position={[-0.12, 0.5, 0.26]}>
          <boxGeometry args={[0.1, 0.1, 0.05]} />
          <meshStandardMaterial color="#222" />
        </mesh>
        {/* Hair */}
        <mesh position={[0, 0.72, 0]}>
          <boxGeometry args={[0.52, 0.15, 0.52]} />
          <meshStandardMaterial color="#4A3000" />
        </mesh>
        {/* Backpack */}
        <mesh position={[-0.32, -0.05, 0]}>
          <boxGeometry args={[0.2, 0.45, 0.4]} />
          <meshStandardMaterial color="#E8763A" />
        </mesh>
        {/* Legs */}
        <mesh position={[0.15, -0.5, 0]}>
          <boxGeometry args={[0.22, 0.35, 0.5]} />
          <meshStandardMaterial color="#2C5282" />
        </mesh>
        <mesh position={[-0.15, -0.5, 0]}>
          <boxGeometry args={[0.22, 0.35, 0.5]} />
          <meshStandardMaterial color="#2C5282" />
        </mesh>
      </group>

      {/* Lighting */}
      <ambientLight intensity={0.8} />
      <directionalLight position={[5, 10, 5]} intensity={0.8} />
    </>
  );
}

function GameWithControls({ soundOn, lives, onWin, onDie }: GameProps) {
  const [collected, setCollected] = useState<Set<string>>(new Set());
  const [collectedList, setCollectedList] = useState<CollectedPowerup[]>([]);
  const [showTrollMsg, setShowTrollMsg] = useState(false);
  const [fakePlatState, setFakePlatState] = useState<FakePlatState>({
    falling: false,
    fallY: -3.5,
    triggered: false,
    opacity: 1,
  });
  const [hint, setHint] = useState("Use ← → to move, SPACE to jump!");

  useEffect(() => {
    const t = setTimeout(() => setHint(""), 4000);
    return () => clearTimeout(t);
  }, []);

  const handlePowerupCollect = useCallback((pu: CollectedPowerup) => {
    setCollected((prev) => {
      if (prev.has(pu.id)) return prev;
      const next = new Set(prev);
      next.add(pu.id);
      return next;
    });
    setCollectedList((prev) => {
      if (prev.find((p) => p.id === pu.id)) return prev;
      return [...prev, pu];
    });
    if (pu.type === "energyDrink") setHint("⚡ Speed boost!");
    else if (pu.type === "textbook") setHint("📖 Watch your step!");
    else if (pu.type === "calculator") setHint("🧮 Obstacles frozen!");
    else if (pu.type === "laptop") setHint("💻 Time slowing...");
    setTimeout(() => setHint(""), 3000);
  }, []);

  const handleFakeTriggered = useCallback(() => {
    setShowTrollMsg(true);
    setTimeout(() => setShowTrollMsg(false), 3000);
  }, []);

  return (
    <div className="relative w-full h-full">
      <Canvas>
        <OrthographicCamera makeDefault position={[0, 0, 20]} zoom={72} />
        <KeyboardControls map={keyMap}>
          <GameScene
            onWin={onWin}
            onDie={onDie}
            onPowerupCollect={handlePowerupCollect}
            onFakeTriggered={handleFakeTriggered}
            collected={collected}
            fakePlatState={fakePlatState}
            setFakePlatState={setFakePlatState}
          />
        </KeyboardControls>
      </Canvas>

      {/* HUD overlay */}
      <HUD lives={lives} powerups={collectedList} hint={hint} />

      {/* Troll message */}
      {showTrollMsg && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50">
          <div className="bg-red-600 text-white text-2xl font-black px-8 py-4 rounded-2xl border-4 border-yellow-400 shadow-2xl text-center animate-bounce">
            😈 IT WAS A TRAP!<br />
            <span className="text-base font-bold">Not all textbooks can be trusted...</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Game(props: GameProps) {
  return <GameWithControls {...props} />;
}
