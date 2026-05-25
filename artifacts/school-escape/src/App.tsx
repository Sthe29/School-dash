import { useState } from "react";
import TitleScreen from "./screens/TitleScreen";
import Game from "./game/Game";
import Game2 from "./game/Game2";
import WinScreen from "./screens/WinScreen";
import DeathScreen from "./screens/DeathScreen";

export type GameState = "title" | "playing1" | "win1" | "playing2" | "win2" | "dead";

export default function App() {
  const [gameState, setGameState] = useState<GameState>("title");
  const [soundOn, setSoundOn] = useState(true);
  const [lives, setLives] = useState(3);
  const [stage, setStage] = useState(1);

  const handleStart = () => {
    setLives(3);
    setStage(1);
    setGameState("playing1");
  };

  const handleWin1 = () => setGameState("win1");
  const handleWin2 = () => setGameState("win2");

  const handleNextStage = () => {
    setLives(3);
    setStage(2);
    setGameState("playing2");
  };

  const handleDie = () => {
    const newLives = lives - 1;
    setLives(newLives);
    setGameState("dead");
  };

  const handleRetry = () => {
    setGameState(stage === 1 ? "playing1" : "playing2");
  };

  const handleRestart = () => {
    setLives(3);
    setStage(1);
    setGameState("playing1");
  };

  const handleMenu = () => {
    setGameState("title");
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

      {gameState === "playing1" && (
        <Game
          soundOn={soundOn}
          lives={lives}
          onWin={handleWin1}
          onDie={handleDie}
        />
      )}

      {gameState === "win1" && (
        <WinScreen
          stage={1}
          onNextStage={handleNextStage}
          onPlayAgain={handleRestart}
          onMenu={handleMenu}
        />
      )}

      {gameState === "playing2" && (
        <Game2
          soundOn={soundOn}
          lives={lives}
          onWin={handleWin2}
          onDie={handleDie}
        />
      )}

      {gameState === "win2" && (
        <WinScreen
          stage={2}
          onPlayAgain={handleRestart}
          onMenu={handleMenu}
        />
      )}

      {gameState === "dead" && (
        <DeathScreen
          lives={lives}
          stage={stage}
          onRetry={handleRetry}
          onMenu={handleMenu}
        />
      )}
    </div>
  );
}
