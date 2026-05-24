"use client"

import { useState } from "react"
import MainMenu from "@/components/ui/main-menu"
import GameCanvas from "@/components/game/game-canvas"

export default function GameLauncher() {
  const [gameState, setGameState] = useState<"menu" | "playing" | "lobby">("menu")
  const [playerName, setPlayerName] = useState("Player")

  const handleStartGame = (mode: "solo" | "duo" | "squad") => {
    console.log("[v0] Starting game in mode:", mode)
    setGameState("playing")
  }

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-black">
      {gameState === "menu" && <MainMenu onStartGame={handleStartGame} playerName={playerName} />}
      {gameState === "playing" && <GameCanvas onExitGame={() => setGameState("menu")} />}
    </div>
  )
}
