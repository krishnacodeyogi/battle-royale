// Network manager for multiplayer communication
export type NetworkMessage =
  | { type: "join"; playerId: string; playerName: string }
  | { type: "leave"; playerId: string }
  | {
      type: "move"
      playerId: string
      position: { x: number; y: number; z: number }
      rotation: { x: number; y: number }
    }
  | {
      type: "shoot"
      playerId: string
      position: { x: number; y: number; z: number }
      direction: { x: number; y: number; z: number }
    }
  | { type: "hit"; playerId: string; targetId: string; damage: number }
  | { type: "death"; playerId: string; killerId: string }
  | { type: "player_list"; players: Array<{ id: string; name: string; kills: number }> }

export class NetworkManager {
  private ws: WebSocket | null = null
  private playerId: string
  private playerName: string
  private isConnected = false
  private messageHandlers: Map<string, (data: any) => void> = new Map()
  private reconnectAttempts = 0
  private maxReconnectAttempts = 5
  private offlineMode = false

  constructor(playerId: string, playerName: string) {
    this.playerId = playerId
    this.playerName = playerName
  }

  public connect(url = "ws://localhost:3001") {
    if (this.offlineMode) {
      return
    }

    if (this.reconnectAttempts === 0) {
      console.log("[v0] Attempting multiplayer connection...")
    }

    try {
      this.ws = new WebSocket(url)

      this.ws.onopen = () => {
        console.log("[v0] Connected to multiplayer server")
        this.isConnected = true
        this.reconnectAttempts = 0

        // Send join message
        this.send({
          type: "join",
          playerId: this.playerId,
          playerName: this.playerName,
        })
      }

      this.ws.onmessage = (event) => {
        try {
          const message: NetworkMessage = JSON.parse(event.data)
          this.handleMessage(message)
        } catch (error) {
          console.error("[v0] Failed to parse network message:", error)
        }
      }

      this.ws.onerror = () => {
        // Silent failure - no server available
      }

      this.ws.onclose = () => {
        if (this.isConnected) {
          console.log("[v0] Disconnected from multiplayer server")
        }
        this.isConnected = false
        this.attemptReconnect(url)
      }
    } catch (error) {
      this.offlineMode = true
    }
  }

  private attemptReconnect(url: string) {
    if (this.reconnectAttempts < 2) {
      this.reconnectAttempts++
      if (this.reconnectAttempts === 1) {
        console.log("[v0] No multiplayer server found. Running in offline mode with AI bots.")
      }
      setTimeout(() => this.connect(url), 3000)
    } else {
      this.offlineMode = true
    }
  }

  private handleMessage(message: NetworkMessage) {
    const handler = this.messageHandlers.get(message.type)
    if (handler) {
      handler(message)
    }
  }

  public on(messageType: string, handler: (data: any) => void) {
    this.messageHandlers.set(messageType, handler)
  }

  public send(message: NetworkMessage) {
    if (this.ws && this.isConnected && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message))
    }
  }

  public sendMove(position: { x: number; y: number; z: number }, rotation: { x: number; y: number }) {
    this.send({
      type: "move",
      playerId: this.playerId,
      position,
      rotation,
    })
  }

  public sendShoot(position: { x: number; y: number; z: number }, direction: { x: number; y: number; z: number }) {
    this.send({
      type: "shoot",
      playerId: this.playerId,
      position,
      direction,
    })
  }

  public sendHit(targetId: string, damage: number) {
    this.send({
      type: "hit",
      playerId: this.playerId,
      targetId,
      damage,
    })
  }

  public disconnect() {
    if (this.ws) {
      this.send({
        type: "leave",
        playerId: this.playerId,
      })
      this.ws.close()
      this.ws = null
    }
    this.isConnected = false
  }

  public getIsConnected(): boolean {
    return this.isConnected
  }
}
