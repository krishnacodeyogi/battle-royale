import * as THREE from "three"

export class PlayerController {
  private camera: THREE.Camera
  private canvas: HTMLCanvasElement
  private moveState = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    sprint: false,
    jump: false,
  }
  private mobileJoystick = {
    x: 0,
    y: 0,
  }
  private mouseState = {
    leftButton: false,
    rightButton: false,
  }
  private velocity = new THREE.Vector3()
  private moveSpeed = 10
  private sprintMultiplier = 1.5
  private jumpVelocity = 0
  private gravity = -20
  private isGrounded = true
  private jumpForce = 8

  // Mouse control
  private euler = new THREE.Euler(0, 0, 0, "YXZ")
  private mouseSensitivity = 0.002
  private lastMouseX = 0
  private lastMouseY = 0
  private isMouseActive = false

  private lastFireTime = 0
  private fireRate = 100 // milliseconds between shots (10 shots per second)

  public onShoot?: () => void

  constructor(camera: THREE.Camera, canvas: HTMLCanvasElement) {
    this.camera = camera
    this.canvas = canvas

    this.setupControls()
  }

  private setupControls() {
    // Keyboard controls
    window.addEventListener("keydown", this.onKeyDown)
    window.addEventListener("keyup", this.onKeyUp)

    // Mouse controls
    this.canvas.addEventListener("mousedown", this.onMouseDown)
    window.addEventListener("mouseup", this.onMouseUp)
    this.canvas.addEventListener("mousemove", this.onMouseMove)

    this.canvas.addEventListener("mouseenter", () => {
      this.isMouseActive = true
    })
    this.canvas.addEventListener("mouseleave", () => {
      this.isMouseActive = false
    })
  }

  private onMouseDown = (event: MouseEvent) => {
    if (!this.isMouseActive) {
      this.isMouseActive = true
      this.lastMouseX = event.clientX
      this.lastMouseY = event.clientY
    }

    if (event.button === 0) {
      // Left click - shoot
      this.mouseState.leftButton = true
    } else if (event.button === 2) {
      // Right click - aim
      this.mouseState.rightButton = true
      event.preventDefault()
    }
  }

  private onMouseUp = (event: MouseEvent) => {
    if (event.button === 0) {
      this.mouseState.leftButton = false
    } else if (event.button === 2) {
      this.mouseState.rightButton = false
    }
  }

  private onKeyDown = (event: KeyboardEvent) => {
    switch (event.code) {
      case "KeyW":
        this.moveState.forward = true
        break
      case "KeyS":
        this.moveState.backward = true
        break
      case "KeyA":
        this.moveState.left = true
        break
      case "KeyD":
        this.moveState.right = true
        break
      case "ShiftLeft":
        this.moveState.sprint = true
        break
      case "Space":
        if (this.isGrounded) {
          this.jumpVelocity = this.jumpForce
          this.isGrounded = false
        }
        break
    }
  }

  private onKeyUp = (event: KeyboardEvent) => {
    switch (event.code) {
      case "KeyW":
        this.moveState.forward = false
        break
      case "KeyS":
        this.moveState.backward = false
        break
      case "KeyA":
        this.moveState.left = false
        break
      case "KeyD":
        this.moveState.right = false
        break
      case "ShiftLeft":
        this.moveState.sprint = false
        break
    }
  }

  private onMouseMove = (event: MouseEvent) => {
    if (!this.isMouseActive) {
      this.lastMouseX = event.clientX
      this.lastMouseY = event.clientY
      return
    }

    const movementX = event.clientX - this.lastMouseX
    const movementY = event.clientY - this.lastMouseY

    this.lastMouseX = event.clientX
    this.lastMouseY = event.clientY

    this.euler.setFromQuaternion(this.camera.quaternion)
    this.euler.y -= movementX * this.mouseSensitivity
    this.euler.x -= movementY * this.mouseSensitivity

    // Clamp vertical rotation
    this.euler.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, this.euler.x))

    this.camera.quaternion.setFromEuler(this.euler)
  }

  public update(delta: number) {
    // Handle continuous shooting while holding left mouse button
    if (this.mouseState.leftButton) {
      const currentTime = Date.now()
      if (currentTime - this.lastFireTime >= this.fireRate) {
        this.onShoot?.()
        this.lastFireTime = currentTime
      }
    }

    const speed = this.moveSpeed * (this.moveState.sprint ? this.sprintMultiplier : 1)

    // Get camera direction
    const direction = new THREE.Vector3()
    this.camera.getWorldDirection(direction)
    direction.y = 0
    direction.normalize()

    // Get right vector
    const right = new THREE.Vector3()
    right.crossVectors(direction, new THREE.Vector3(0, 1, 0)).normalize()

    // Calculate movement
    this.velocity.set(0, 0, 0)

    if (this.mobileJoystick.x !== 0 || this.mobileJoystick.y !== 0) {
      // Forward/backward based on joystick Y
      this.velocity.add(direction.multiplyScalar(-this.mobileJoystick.y * speed * delta))
      // Left/right based on joystick X
      this.velocity.add(right.multiplyScalar(this.mobileJoystick.x * speed * delta))
    }

    // Keyboard movement (existing)
    if (this.moveState.forward) {
      this.velocity.add(direction.clone().multiplyScalar(speed * delta))
    }
    if (this.moveState.backward) {
      this.velocity.add(direction.clone().multiplyScalar(-speed * delta))
    }
    if (this.moveState.left) {
      this.velocity.add(right.clone().multiplyScalar(-speed * delta))
    }
    if (this.moveState.right) {
      this.velocity.add(right.clone().multiplyScalar(speed * delta))
    }

    // Apply gravity and jumping
    this.jumpVelocity += this.gravity * delta
    this.camera.position.y += this.jumpVelocity * delta

    // Apply movement
    this.camera.position.add(this.velocity)

    // Keep camera above ground and check if grounded
    const groundLevel = 2
    if (this.camera.position.y <= groundLevel) {
      this.camera.position.y = groundLevel
      this.jumpVelocity = 0
      this.isGrounded = true
    }
  }

  public dispose() {
    window.removeEventListener("keydown", this.onKeyDown)
    window.removeEventListener("keyup", this.onKeyUp)
    window.removeEventListener("mouseup", this.onMouseUp)
  }

  public setMobileMovement(x: number, y: number) {
    this.mobileJoystick.x = x
    this.mobileJoystick.y = y
  }

  public setMobileShooting(shooting: boolean) {
    this.mouseState.leftButton = shooting
  }

  public mobileJump() {
    if (this.isGrounded) {
      this.jumpVelocity = this.jumpForce
      this.isGrounded = false
    }
  }

  public setAiming(aiming: boolean) {
    // Can be used for zoom or aim down sights in future
    this.mouseState.rightButton = aiming
  }

  public setMobileCameraRotation(deltaX: number, deltaY: number) {
    const sensitivity = 0.003

    this.euler.setFromQuaternion(this.camera.quaternion)
    this.euler.y -= deltaX * sensitivity
    this.euler.x -= deltaY * sensitivity

    // Clamp vertical rotation
    this.euler.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, this.euler.x))

    this.camera.quaternion.setFromEuler(this.euler)
  }
}
