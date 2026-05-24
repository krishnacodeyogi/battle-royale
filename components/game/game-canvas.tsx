"use client"

import { useRef, useEffect, useState } from "react"
import GameHUD from "@/components/game/game-hud"
import { GameEngine } from "@/lib/game/game-engine"
import type { GameState } from "@/lib/game/types"
import MobileControls from "@/components/game/mobile-controls"

interface GameCanvasProps {
  onExitGame: () => void
}

export default function GameCanvas({ onExitGame }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const gameEngineRef = useRef<GameEngine | null>(null)
  const [showInstructions, setShowInstructions] = useState(true)
  const [gameState, setGameState] = useState<GameState>({
    health: 100,
    armor: 0,
    ammo: 30,
    maxAmmo: 30,
    kills: 0,
    playersAlive: 50,
    position: { x: 0, y: 0, z: 0 },
    isAiming: false,
    currentWeapon: "Assault Rifle",
  })

  useEffect(() => {
    if (!canvasRef.current) return

    const canvas = canvasRef.current
    canvas.style.cursor = "none"
    canvas.style.setProperty("cursor", "none", "important")

    const handleFirstClick = () => {
      setShowInstructions(false)
      canvas.removeEventListener("click", handleFirstClick)
    }
    canvas.addEventListener("click", handleFirstClick)

    // Initialize game engine
    const engine = new GameEngine(canvasRef.current)
    gameEngineRef.current = engine

    // Set up game state update callback
    engine.onStateUpdate = (newState: Partial<GameState>) => {
      setGameState((prev) => ({ ...prev, ...newState }))
    }

    // Start the game
    engine.start()

    // Cleanup
    return () => {
      canvas.removeEventListener("click", handleFirstClick)
      engine.dispose()
    }
  }, [])

  const handleMobileMove = (x: number, y: number) => {
    if (gameEngineRef.current?.playerController) {
      gameEngineRef.current.playerController.setMobileMovement(x, y)
    }
  }

  const handleMobileShoot = (shooting: boolean) => {
    if (gameEngineRef.current?.playerController) {
      gameEngineRef.current.playerController.setMobileShooting(shooting)
    }
  }

  const handleMobileJump = () => {
    if (gameEngineRef.current?.playerController) {
      gameEngineRef.current.playerController.mobileJump()
    }
  }

  const handleMobileAim = (aiming: boolean) => {
    if (gameEngineRef.current?.playerController) {
      gameEngineRef.current.playerController.setAiming(aiming)
    }
  }

  const handleMobileCameraRotate = (deltaX: number, deltaY: number) => {
    if (gameEngineRef.current?.playerController) {
      gameEngineRef.current.playerController.setMobileCameraRotation(deltaX, deltaY)
    }
  }

  return (
    <div className="relative h-screen w-screen">
      {/* Three.js Canvas */}
      <canvas
        ref={canvasRef}
        className="game-canvas absolute inset-0 h-full w-full select-none"
        style={{
          touchAction: "none",
          cursor: "none",
          pointerEvents: "auto",
        }}
      />

      {/* Game HUD Overlay */}
      <GameHUD gameState={gameState} onExitGame={onExitGame} />

      <MobileControls
        onMove={handleMobileMove}
        onShoot={handleMobileShoot}
        onJump={handleMobileJump}
        onAim={handleMobileAim}
        onCameraRotate={handleMobileCameraRotate}
      />

      {showInstructions && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="mx-4 rounded-lg bg-black/80 px-4 py-2 text-center text-white backdrop-blur-sm md:px-6 md:py-3">
            <p className="text-sm font-semibold md:text-lg">Click to Start Playing</p>
            <p className="text-xs text-gray-300 md:text-sm">Use WASD to move, Mouse to look, Left Click to shoot</p>
          </div>
        </div>
      )}
    </div>
  )
}
