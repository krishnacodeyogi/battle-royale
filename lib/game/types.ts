// Core game types and interfaces

export interface Vector3 {
  x: number
  y: number
  z: number
}

export interface GameState {
  health: number
  armor: number
  ammo: number
  maxAmmo: number
  kills: number
  playersAlive: number
  position: Vector3
  isAiming: boolean
  currentWeapon: string
}

export interface Player {
  id: string
  name: string
  position: Vector3
  rotation: Vector3
  health: number
  armor: number
  isAlive: boolean
  kills: number
  currentWeapon: Weapon | null
}

export interface Weapon {
  id: string
  name: string
  type: "pistol" | "smg" | "assault_rifle" | "sniper" | "shotgun"
  damage: number
  fireRate: number
  reloadTime: number
  recoil: number
  ammo: number
  maxAmmo: number
  magazineSize: number
}

export interface Bullet {
  id: string
  position: Vector3
  direction: Vector3
  speed: number
  damage: number
  ownerId: string
}

export interface LootItem {
  id: string
  type: "weapon" | "ammo" | "health" | "armor" | "attachment"
  position: Vector3
  data: any
}

export const WEAPONS: Record<string, Omit<Weapon, "id" | "ammo">> = {
  PISTOL: {
    name: "M9 Pistol",
    type: "pistol",
    damage: 20,
    fireRate: 400,
    reloadTime: 1.5,
    recoil: 0.1,
    maxAmmo: 90,
    magazineSize: 15,
  },
  SMG: {
    name: "MP5 SMG",
    type: "smg",
    damage: 18,
    fireRate: 120,
    reloadTime: 2,
    recoil: 0.15,
    maxAmmo: 150,
    magazineSize: 30,
  },
  ASSAULT_RIFLE: {
    name: "M4A1 Assault Rifle",
    type: "assault_rifle",
    damage: 30,
    fireRate: 200,
    reloadTime: 2.5,
    recoil: 0.2,
    maxAmmo: 120,
    magazineSize: 30,
  },
  SNIPER: {
    name: "AWM Sniper",
    type: "sniper",
    damage: 100,
    fireRate: 1200,
    reloadTime: 3,
    recoil: 0.8,
    maxAmmo: 30,
    magazineSize: 5,
  },
  SHOTGUN: {
    name: "M870 Shotgun",
    type: "shotgun",
    damage: 80,
    fireRate: 800,
    reloadTime: 3.5,
    recoil: 0.6,
    maxAmmo: 40,
    magazineSize: 8,
  },
}
