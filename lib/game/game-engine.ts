import * as THREE from "three"
import { PlayerController } from "./player-controller"
import { WeaponSystem } from "./weapon-system"
import { AIBot } from "./ai-bot"
import { NetworkManager } from "../multiplayer/network-manager"
import type { GameState } from "./types"

export class GameEngine {
  private canvas: HTMLCanvasElement
  private scene: THREE.Scene
  private camera: THREE.PerspectiveCamera
  private renderer: THREE.WebGLRenderer
  public playerController: PlayerController
  private weaponSystem: WeaponSystem
  private networkManager: NetworkManager
  private bots: Map<string, AIBot> = new Map()
  private animationFrameId: number | null = null
  private clock: THREE.Clock
  private playersAlive = 50
  private kills = 0

  public onStateUpdate?: (state: Partial<GameState>) => void

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    this.clock = new THREE.Clock()

    // Initialize Three.js scene
    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(0x87ceeb)
    this.scene.fog = new THREE.Fog(0x87ceeb, 50, 500)

    // Setup camera
    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000)
    this.camera.position.set(0, 5, 10)

    // Setup renderer
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
    })
    this.renderer.setSize(window.innerWidth, window.innerHeight)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap

    // Initialize game systems
    this.playerController = new PlayerController(this.camera, this.canvas)
    this.weaponSystem = new WeaponSystem(this.scene, this.onHitTarget)

    this.playerController.onShoot = () => {
      console.log("[v0] Player controller triggered shoot")
      const direction = new THREE.Vector3()
      this.camera.getWorldDirection(direction)
      console.log("[v0] Camera position:", this.camera.position, "direction:", direction)
      this.weaponSystem.shoot(this.camera.position.clone(), direction)
    }

    // Initialize network manager
    const playerId = `player_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    this.networkManager = new NetworkManager(playerId, "Player")

    // Setup network event handlers
    this.setupNetworkHandlers()

    // Try to connect (will fallback to offline mode if server unavailable)
    this.networkManager.connect()

    // Setup world
    this.setupWorld()
    this.setupLighting()

    // Spawn AI bots for offline/practice mode
    this.spawnBots(8)

    // Handle window resize
    window.addEventListener("resize", this.handleResize)

    console.log("[v0] Game engine initialized")
  }

  private setupNetworkHandlers() {
    this.networkManager.on("player_list", (data) => {
      console.log("[v0] Received player list:", data.players)
    })

    this.networkManager.on("move", (data) => {
      // Update other player positions
      console.log("[v0] Player moved:", data.playerId)
    })

    this.networkManager.on("shoot", (data) => {
      // Display other player shots
      console.log("[v0] Player shot:", data.playerId)
    })

    this.networkManager.on("death", (data) => {
      console.log("[v0] Player died:", data.playerId)
      this.playersAlive--
    })
  }

  private spawnBots(count: number) {
    for (let i = 0; i < count; i++) {
      const botId = `bot_${i}`
      const botName = `Bot ${i + 1}`
      const bot = new AIBot(botId, botName, this.scene)
      this.bots.set(botId, bot)
    }
    console.log(`[v0] Spawned ${count} AI bots`)
  }

  private onHitTarget = (targetPosition: THREE.Vector3, damage: number) => {
    this.bots.forEach((bot) => {
      const distance = bot.position.distanceTo(targetPosition)
      if (distance < 2 && bot.isAlive) {
        const died = bot.takeDamage(damage)
        if (died) {
          this.kills++
          this.playersAlive--
          console.log("[v0] Bot eliminated! Kills:", this.kills)
        }
      }
    })
  }

  private setupWorld() {
    // Create ground plane
    const groundGeometry = new THREE.PlaneGeometry(500, 500)
    const groundMaterial = new THREE.MeshStandardMaterial({
      color: 0x3a5f3a,
      roughness: 0.8,
    })
    const ground = new THREE.Mesh(groundGeometry, groundMaterial)
    ground.rotation.x = -Math.PI / 2
    ground.receiveShadow = true
    this.scene.add(ground)

    // Add some buildings/obstacles
    this.createBuildings()

    // Add trees
    this.createTrees()
  }

  private createBuildings() {
    const buildingPositions = [
      { x: 20, z: -30 },
      { x: -25, z: -20 },
      { x: 40, z: 10 },
      { x: -30, z: 30 },
      { x: 10, z: 40 },
    ]

    buildingPositions.forEach((pos) => {
      const height = Math.random() * 10 + 10
      const width = Math.random() * 5 + 5
      const depth = Math.random() * 5 + 5

      const geometry = new THREE.BoxGeometry(width, height, depth)
      const material = new THREE.MeshStandardMaterial({
        color: 0x808080,
        roughness: 0.7,
      })
      const building = new THREE.Mesh(geometry, material)
      building.position.set(pos.x, height / 2, pos.z)
      building.castShadow = true
      building.receiveShadow = true
      this.scene.add(building)
    })
  }

  private createTrees() {
    const treeCount = 30
    for (let i = 0; i < treeCount; i++) {
      const x = (Math.random() - 0.5) * 200
      const z = (Math.random() - 0.5) * 200

      // Tree trunk
      const trunkGeometry = new THREE.CylinderGeometry(0.3, 0.5, 4)
      const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x4a3425 })
      const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial)
      trunk.position.set(x, 2, z)
      trunk.castShadow = true
      this.scene.add(trunk)

      // Tree foliage
      const foliageGeometry = new THREE.SphereGeometry(3, 8, 8)
      const foliageMaterial = new THREE.MeshStandardMaterial({ color: 0x2d5016 })
      const foliage = new THREE.Mesh(foliageGeometry, foliageMaterial)
      foliage.position.set(x, 6, z)
      foliage.castShadow = true
      this.scene.add(foliage)
    }
  }

  private setupLighting() {
    // Ambient light
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6)
    this.scene.add(ambientLight)

    // Directional light (sun)
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8)
    directionalLight.position.set(50, 100, 50)
    directionalLight.castShadow = true
    directionalLight.shadow.mapSize.width = 2048
    directionalLight.shadow.mapSize.height = 2048
    directionalLight.shadow.camera.near = 0.5
    directionalLight.shadow.camera.far = 500
    directionalLight.shadow.camera.left = -100
    directionalLight.shadow.camera.right = 100
    directionalLight.shadow.camera.top = 100
    directionalLight.shadow.camera.bottom = -100
    this.scene.add(directionalLight)
  }

  private handleResize = () => {
    this.camera.aspect = window.innerWidth / window.innerHeight
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(window.innerWidth, window.innerHeight)
  }

  public start() {
    console.log("[v0] Game started")
    this.animate()
  }

  private animate = () => {
    this.animationFrameId = requestAnimationFrame(this.animate)

    const delta = this.clock.getDelta()

    // Update systems
    this.playerController.update(delta)
    this.weaponSystem.update(delta)

    this.bots.forEach((bot) => {
      bot.update(delta, this.camera.position)
    })

    if (this.networkManager.getIsConnected() && Math.random() < 0.1) {
      const position = this.camera.position
      const rotation = this.camera.rotation
      this.networkManager.sendMove({ x: position.x, y: position.y, z: position.z }, { x: rotation.x, y: rotation.y })
    }

    // Update game state for UI
    if (this.onStateUpdate) {
      const position = this.camera.position
      this.onStateUpdate({
        position: { x: position.x, y: position.y, z: position.z },
        kills: this.kills,
        playersAlive: this.playersAlive,
      })
    }

    this.renderer.render(this.scene, this.camera)
  }

  public dispose() {
    console.log("[v0] Disposing game engine")

    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId)
    }

    this.bots.forEach((bot) => bot.dispose(this.scene))
    this.bots.clear()

    this.networkManager.disconnect()

    window.removeEventListener("resize", this.handleResize)
    this.playerController.dispose()
    this.renderer.dispose()
  }
}
