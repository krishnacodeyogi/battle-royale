"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Crosshair, X } from "lucide-react"
import type { GameState } from "@/lib/game/types"

interface GameHUDProps {
  gameState: GameState
  onExitGame: () => void
}

export default function GameHUD({ gameState, onExitGame }: GameHUDProps) {
  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      {/* Top Bar - Players Alive */}
      <div className="flex justify-center p-2 md:p-4">
        <Card className="pointer-events-auto border-accent-cyan/30 bg-zinc-950/60 backdrop-blur-md md:bg-zinc-950/80">
          <CardContent className="px-3 py-1 md:px-6 md:py-2">
            <p className="font-mono font-bold text-accent-cyan text-sm md:text-xl">
              {gameState.playersAlive} <span className="text-xs text-zinc-400 md:text-sm">ALIVE</span>
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Center Crosshair */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <Crosshair
          className="text-accent-cyan drop-shadow-[0_0_8px_rgba(79,209,197,0.8)]"
          size={32}
          strokeWidth={1.5}
        />
      </div>

      <div className="absolute bottom-32 left-2 flex flex-col gap-2 sm:bottom-40 md:bottom-6 md:left-6 md:gap-3 lg:bottom-6">
        <Card className="border-accent-cyan/30 bg-zinc-950/60 backdrop-blur-md md:bg-zinc-950/80">
          <CardContent className="p-2 md:p-4">
            <div className="mb-1 flex items-center justify-between md:mb-2">
              <span className="font-mono text-[10px] text-zinc-400 uppercase tracking-wider md:text-xs">Health</span>
              <span className="font-mono font-bold text-accent-cyan text-sm md:text-lg">{gameState.health}</span>
            </div>
            <div className="h-1.5 w-28 overflow-hidden rounded-full bg-zinc-800 md:h-2 md:w-48">
              <div
                className="h-full bg-gradient-to-r from-red-500 to-accent-cyan transition-all duration-300"
                style={{ width: `${gameState.health}%` }}
              />
            </div>
          </CardContent>
        </Card>

        {gameState.armor > 0 && (
          <Card className="border-accent-cyan/30 bg-zinc-950/60 backdrop-blur-md md:bg-zinc-950/80">
            <CardContent className="p-2 md:p-4">
              <div className="mb-1 flex items-center justify-between md:mb-2">
                <span className="font-mono text-[10px] text-zinc-400 uppercase tracking-wider md:text-xs">Armor</span>
                <span className="font-mono font-bold text-blue-400 text-sm md:text-lg">{gameState.armor}</span>
              </div>
              <div className="h-1.5 w-28 overflow-hidden rounded-full bg-zinc-800 md:h-2 md:w-48">
                <div
                  className="h-full bg-blue-500 transition-all duration-300"
                  style={{ width: `${gameState.armor}%` }}
                />
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <div className="absolute bottom-44 right-2 sm:bottom-52 md:bottom-6 md:right-6 lg:bottom-6">
        <Card className="border-accent-cyan/30 bg-zinc-950/60 backdrop-blur-md md:bg-zinc-950/80">
          <CardContent className="p-2 md:p-4">
            <div className="text-right">
              <p className="mb-0.5 font-mono text-[9px] text-zinc-400 uppercase tracking-wider md:mb-1 md:text-xs">
                {gameState.currentWeapon}
              </p>
              <p className="font-mono font-bold text-xl text-accent-cyan md:text-4xl">
                {gameState.ammo}
                <span className="text-xs text-zinc-500 md:text-lg">/{gameState.maxAmmo}</span>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top Right - Kills & Exit */}
      <div className="absolute right-2 top-2 flex gap-2 md:right-6 md:top-6 md:gap-3">
        <Card className="border-accent-cyan/30 bg-zinc-950/60 backdrop-blur-md md:bg-zinc-950/80">
          <CardContent className="px-3 py-1.5 md:px-6 md:py-3">
            <p className="font-mono font-bold text-accent-cyan text-sm md:text-xl">
              {gameState.kills} <span className="text-xs text-zinc-400 md:text-sm">KILLS</span>
            </p>
          </CardContent>
        </Card>
        <Button
          onClick={onExitGame}
          variant="outline"
          size="icon"
          className="pointer-events-auto size-8 border-red-500/30 bg-zinc-950/60 text-red-500 hover:border-red-500 hover:bg-red-500/10 hover:text-red-400 md:size-10 md:bg-zinc-950/80"
        >
          <X size={16} className="md:size-20" />
        </Button>
      </div>

      {/* Mini-map (Top Left) */}
      <div className="absolute left-2 top-2 md:left-6 md:top-6">
        <Card className="border-accent-cyan/30 bg-zinc-950/60 backdrop-blur-md md:bg-zinc-950/80">
          <CardContent className="p-0">
            <div className="relative size-20 overflow-hidden rounded-lg md:size-48">
              {/* Simplified minimap */}
              <div className="h-full w-full bg-zinc-900">
                <div className="absolute inset-0 border border-accent-cyan/20" />
                {/* Player position indicator */}
                <div className="absolute left-1/2 top-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent-cyan shadow-[0_0_8px_rgba(79,209,197,0.8)] md:size-2" />
                {/* Safe zone indicator */}
                <div className="absolute inset-2 rounded-full border border-blue-500/50 md:inset-4 md:border-2" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
