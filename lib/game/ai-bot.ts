import * as THREE from "three"
import type { Player, Weapon } from "./types"

export class AIBot implements Player {
  public id: string
  public name: string
  public position: THREE.Vector3
  public rotation: THREE.Vector3
  public health: number
  public armor: number
  public isAlive: boolean
  public kills: number
  public currentWeapon: Weapon | null
  public mesh: THREE.Group
  private target: THREE.Vector3 | null = null
  private moveSpeed = 3
  private lastShootTime = 0
  private shootCooldown = 2000 // ms
  private detectionRange = 50
  private shootingRange = 30

  constructor(id: string, name: string, scene: THREE.Scene, spawnPosition?: THREE.Vector3) {
    this.id = id
    this.name = name
    this.position = spawnPosition || new THREE.Vector3((Math.random() - 0.5) * 100, 0, (Math.random() - 0.5) * 100)
    this.rotation = new THREE.Vector3(0, Math.random() * Math.PI * 2, 0)
    this.health = 100
    this.armor = 0
    this.isAlive = true
    this.kills = 0
    this.currentWeapon = null

    // Create bot mesh
    this.mesh = this.createBotMesh()
    this.mesh.position.copy(this.position)
    scene.add(this.mesh)
  }

  private createBotMesh(): THREE.Group {
    const group = new THREE.Group()

    // Body
    const bodyGeometry = new THREE.CapsuleGeometry(0.5, 1.5, 4, 8)
    const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0xff6b6b })
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial)
    body.castShadow = true
    group.add(body)

    // Head
    const headGeometry = new THREE.SphereGeometry(0.4, 8, 8)
    const headMaterial = new THREE.MeshStandardMaterial({ color: 0xffb4b4 })
    const head = new THREE.Mesh(headGeometry, headMaterial)
    head.position.y = 1.5
    head.castShadow = true
    group.add(head)

    return group
  }

  public update(delta: number, playerPosition: THREE.Vector3) {
    if (!this.isAlive) return

    // Calculate distance to player
    const distanceToPlayer = this.position.distanceTo(playerPosition)

    // AI behavior
    if (distanceToPlayer < this.detectionRange) {
      // Move towards player if too far
      if (distanceToPlayer > this.shootingRange) {
        const direction = new THREE.Vector3().subVectors(playerPosition, this.position).normalize()

        this.position.add(direction.multiplyScalar(this.moveSpeed * delta))

        // Update rotation to face player
        this.rotation.y = Math.atan2(direction.x, direction.z)
      }

      // Shoot if in range and cooldown ready
      const now = Date.now()
      if (distanceToPlayer < this.shootingRange && now - this.lastShootTime > this.shootCooldown) {
        this.shoot(playerPosition)
        this.lastShootTime = now
      }
    } else {
      // Random wandering
      if (!this.target || this.position.distanceTo(this.target) < 2) {
        this.target = new THREE.Vector3((Math.random() - 0.5) * 100, 0, (Math.random() - 0.5) * 100)
      }

      const direction = new THREE.Vector3().subVectors(this.target, this.position).normalize()

      this.position.add(direction.multiplyScalar(this.moveSpeed * delta))
      this.rotation.y = Math.atan2(direction.x, direction.z)
    }

    // Update mesh position and rotation
    this.mesh.position.copy(this.position)
    this.mesh.rotation.y = this.rotation.y
  }

  private shoot(targetPosition: THREE.Vector3) {
    // Shooting logic will be handled by the game engine
  }

  public takeDamage(damage: number): boolean {
    if (!this.isAlive) return false

    if (this.armor > 0) {
      const armorDamage = Math.min(this.armor, damage * 0.5)
      this.armor -= armorDamage
      damage -= armorDamage
    }

    this.health -= damage

    if (this.health <= 0) {
      this.health = 0
      this.isAlive = false
      this.die()
      return true // Bot died
    }

    return false
  }

  private die() {
    // Death animation or effects can be added here
    this.mesh.visible = false
  }

  public dispose(scene: THREE.Scene) {
    scene.remove(this.mesh)
  }
}
