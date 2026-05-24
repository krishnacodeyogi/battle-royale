"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Play, Users, UserCircle, Settings, Trophy } from "lucide-react"

interface MainMenuProps {
  onStartGame: (mode: "solo" | "duo" | "squad") => void
  playerName: string
}

export default function MainMenu({ onStartGame, playerName }: MainMenuProps) {
  const [selectedMode, setSelectedMode] = useState<"solo" | "duo" | "squad">("solo")

  return (
    <div className="relative flex h-screen w-screen items-center justify-center">
      {/* Background with video placeholder */}
      <div className="absolute inset-0 bg-gradient-to-br from-zinc-900 via-zinc-950 to-black">
        <div className="absolute inset-0 bg-[url('/battle-royale-island-aerial-view.jpg')] bg-cover bg-center opacity-20 blur-sm" />
      </div>

      {/* Animated grid overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(79,209,197,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(79,209,197,0.03)_1px,transparent_1px)] bg-[size:50px_50px]" />

      {/* Main content */}
      <div className="relative z-10 flex w-full max-w-6xl flex-col items-center gap-8 px-4">
        {/* Logo/Title */}
        <div className="text-center">
          <h1 className="mb-2 font-bold text-6xl text-accent-cyan tracking-wider">LAST STAND</h1>
          <p className="font-medium text-lg text-zinc-400 tracking-wide">Battle Royale</p>
        </div>

        {/* Mode Selection */}
        <Card className="border-accent-cyan/20 bg-zinc-950/90 backdrop-blur-md">
          <CardContent className="p-6">
            <div className="mb-4 text-center">
              <p className="font-medium text-accent-cyan text-sm uppercase tracking-wider">Select Mode</p>
            </div>
            <div className="flex gap-4">
              {[
                { mode: "solo" as const, icon: UserCircle, label: "Solo" },
                { mode: "duo" as const, icon: Users, label: "Duo" },
                { mode: "squad" as const, icon: Users, label: "Squad" },
              ].map(({ mode, icon: Icon, label }) => (
                <button
                  key={mode}
                  onClick={() => setSelectedMode(mode)}
                  className={`flex flex-col items-center gap-2 rounded-lg border p-6 transition-all ${
                    selectedMode === mode
                      ? "border-accent-cyan bg-accent-cyan/10"
                      : "border-zinc-800 bg-zinc-900/50 hover:border-accent-cyan/50"
                  }`}
                >
                  <Icon className={selectedMode === mode ? "text-accent-cyan" : "text-zinc-400"} size={32} />
                  <span
                    className={`font-medium text-sm uppercase tracking-wide ${
                      selectedMode === mode ? "text-accent-cyan" : "text-zinc-400"
                    }`}
                  >
                    {label}
                  </span>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Play Button */}
        <Button
          onClick={() => onStartGame(selectedMode)}
          size="lg"
          className="group relative h-14 bg-accent-cyan px-12 font-bold text-black text-lg uppercase tracking-wider hover:bg-accent-cyan/90"
        >
          <Play className="mr-2" size={20} fill="currentColor" />
          Start Battle
          <div className="absolute inset-0 rounded-md bg-accent-cyan opacity-0 blur-xl transition-opacity group-hover:opacity-50" />
        </Button>

        {/* Bottom Navigation */}
        <div className="flex gap-4">
          <Button
            variant="outline"
            className="border-accent-cyan/30 bg-zinc-950/50 text-zinc-300 hover:border-accent-cyan hover:text-accent-cyan"
          >
            <Settings className="mr-2" size={16} />
            Settings
          </Button>
          <Button
            variant="outline"
            className="border-accent-cyan/30 bg-zinc-950/50 text-zinc-300 hover:border-accent-cyan hover:text-accent-cyan"
          >
            <Trophy className="mr-2" size={16} />
            Leaderboard
          </Button>
        </div>

        {/* Player info */}
        <div className="absolute bottom-6 left-6">
          <Card className="border-accent-cyan/20 bg-zinc-950/80 backdrop-blur-md">
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex size-12 items-center justify-center rounded-full bg-accent-cyan/10 border border-accent-cyan/30">
                <UserCircle className="text-accent-cyan" size={24} />
              </div>
              <div>
                <p className="font-medium text-sm text-accent-cyan">{playerName}</p>
                <p className="text-xs text-zinc-500">Level 1</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
