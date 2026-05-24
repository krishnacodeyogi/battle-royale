"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, Crown, Wifi, WifiOff } from "lucide-react"

interface Player {
  id: string
  name: string
  isLeader: boolean
  isReady: boolean
}

interface LobbyProps {
  players: Player[]
  isConnected: boolean
  onReady: () => void
  onStartGame: () => void
  isLeader: boolean
}

export default function Lobby({ players, isConnected, onReady, onStartGame, isLeader }: LobbyProps) {
  const [isReady, setIsReady] = useState(false)

  const handleReady = () => {
    setIsReady(!isReady)
    onReady()
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-zinc-900 via-zinc-950 to-black p-4">
      <Card className="w-full max-w-2xl border-accent-cyan/20 bg-zinc-950/90 backdrop-blur-md">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 font-bold text-2xl text-accent-cyan">
              <Users size={24} />
              Game Lobby
            </CardTitle>
            <div className="flex items-center gap-2">
              {isConnected ? (
                <>
                  <Wifi className="text-green-500" size={20} />
                  <span className="text-green-500 text-sm">Online</span>
                </>
              ) : (
                <>
                  <WifiOff className="text-yellow-500" size={20} />
                  <span className="text-yellow-500 text-sm">Offline Mode</span>
                </>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Player List */}
          <div className="space-y-2">
            {players.map((player) => (
              <div
                key={player.id}
                className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900/50 p-3"
              >
                <div className="flex items-center gap-3">
                  {player.isLeader && <Crown className="text-yellow-500" size={20} />}
                  <span className="font-medium text-zinc-200">{player.name}</span>
                </div>
                <div>
                  {player.isReady ? (
                    <span className="rounded-full bg-green-500/20 px-3 py-1 font-medium text-green-500 text-xs">
                      READY
                    </span>
                  ) : (
                    <span className="rounded-full bg-zinc-800 px-3 py-1 text-xs text-zinc-500">WAITING</span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4">
            {isLeader ? (
              <Button
                onClick={onStartGame}
                className="flex-1 bg-accent-cyan font-bold text-black hover:bg-accent-cyan/90"
                disabled={!players.every((p) => p.isReady)}
              >
                Start Game
              </Button>
            ) : (
              <Button
                onClick={handleReady}
                className={`flex-1 font-bold ${
                  isReady
                    ? "bg-zinc-800 text-zinc-400 hover:bg-zinc-700"
                    : "bg-accent-cyan text-black hover:bg-accent-cyan/90"
                }`}
              >
                {isReady ? "Not Ready" : "Ready"}
              </Button>
            )}
          </div>

          {/* Info */}
          {!isConnected && (
            <p className="text-center text-sm text-zinc-500">
              Playing in offline mode with AI bots. Connect to server for multiplayer.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
