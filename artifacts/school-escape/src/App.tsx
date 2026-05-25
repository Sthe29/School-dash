import { useState } from "react";
import TitleScreen from "./screens/TitleScreen";
import Game from "./game/Game";
import WinScreen from "./screens/WinScreen";
import DeathScreen from "./screens/DeathScreen";

export type GameState = "title" | "playing" | "win" | "dead";

export default function App() {
  const [gameState, setGameState] = useState<GameState>("title");
  const [soundOn, setSoundOn] = useState(true);
  const [lives, setLives] = useState(3);

  const handleStart = () => {
    setLives(3);
    setGameState("playing");
  };

  const handleWin = () => setGameState("win");

  const handleDie = () => {
    const newLives = lives - 1;
    setLives(newLives);
    if (newLives <= 0) {
      setGameState("dead");
    } else {
      setGameState("dead");
    }
  };

  const handleRestart = () => {
    setLives(3);
    setGameState("playing");
  };

  const handleRetry = () => {
    setGameState("playing");
  };

  return (
    <div className="w-screen h-screen overflow-hidden bg-black">
      {gameState === "title" && (
        <TitleScreen
          soundOn={soundOn}
          onToggleSound={() => setSoundOn((s) => !s)}
          onStart={handleStart}
        />
      )}
      {gameState === "playing" && (
        <Game
          soundOn={soundOn}
          lives={lives}
          onWin={handleWin}
          onDie={handleDie}
        />
      )}
      {gameState === "win" && (
        <WinScreen onPlayAgain={handleRestart} />
      )}
      {gameState === "dead" && (
        <DeathScreen lives={lives} onRetry={handleRetry} onMenu={handleRestart} />
      )}
    </div>
  );
}
