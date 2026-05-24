import * as THREE from "three"
import type { Bullet } from "./types"

export class WeaponSystem {
  private scene: THREE.Scene
  private bullets: Map<string, Bullet & { mesh: THREE.Mesh }> = new Map()
  private bulletSpeed = 100
  private onHitCallback?: (position: THREE.Vector3, damage: number) => void

  constructor(scene: THREE.Scene, onHitCallback?: (position: THREE.Vector3, damage: number) => void) {
    this.scene = scene
    this.onHitCallback = onHitCallback
  }

  public shoot(position: THREE.Vector3, direction: THREE.Vector3) {
    const bulletId = `bullet_${Date.now()}_${Math.random()}`

    console.log("[v0] Creating bullet at:", position, "direction:", direction)

    // Create bullet mesh
    const geometry = new THREE.SphereGeometry(0.1)
    const material = new THREE.MeshBasicMaterial({ color: 0xffff00 })
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.copy(position)
    this.scene.add(mesh)

    const bullet: Bullet & { mesh: THREE.Mesh } = {
      id: bulletId,
      position: { x: position.x, y: position.y, z: position.z },
      direction: { x: direction.x, y: direction.y, z: direction.z },
      speed: this.bulletSpeed,
      damage: 30,
      ownerId: "player",
      mesh,
    }

    this.bullets.set(bulletId, bullet)

    console.log("[v0] Bullet fired! Total bullets:", this.bullets.size)
  }

  public update(delta: number) {
    // Update all bullets
    this.bullets.forEach((bullet, id) => {
      // Move bullet
      bullet.position.x += bullet.direction.x * bullet.speed * delta
      bullet.position.y += bullet.direction.y * bullet.speed * delta
      bullet.position.z += bullet.direction.z * bullet.speed * delta

      bullet.mesh.position.set(bullet.position.x, bullet.position.y, bullet.position.z)

      if (this.onHitCallback) {
        const bulletPos = new THREE.Vector3(bullet.position.x, bullet.position.y, bullet.position.z)
        this.onHitCallback(bulletPos, bullet.damage)
      }

      // Remove bullet if too far
      const distance = Math.sqrt(bullet.position.x ** 2 + bullet.position.y ** 2 + bullet.position.z ** 2)
      if (distance > 500) {
        this.scene.remove(bullet.mesh)
        this.bullets.delete(id)
      }
    })
  }

  public dispose() {
    this.bullets.forEach((bullet) => {
      this.scene.remove(bullet.mesh)
    })
    this.bullets.clear()
  }
}
