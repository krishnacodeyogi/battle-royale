"use client"

import type React from "react"
import { useRef, useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Crosshair, ArrowUp } from "lucide-react"

interface MobileControlsProps {
  onMove: (x: number, y: number) => void
  onShoot: (shooting: boolean) => void
  onJump: () => void
  onAim: (aiming: boolean) => void
  onCameraRotate: (deltaX: number, deltaY: number) => void
}

export default function MobileControls({ onMove, onShoot, onJump, onAim, onCameraRotate }: MobileControlsProps) {
  const joystickRef = useRef<HTMLDivElement>(null)
  const cameraAreaRef = useRef<HTMLDivElement>(null)
  const [joystickActive, setJoystickActive] = useState(false)
  const [joystickPosition, setJoystickPosition] = useState({ x: 0, y: 0 })
  const [isShooting, setIsShooting] = useState(false)
  const [isAiming, setIsAiming] = useState(false)
  const [isMobile, setIsMobile] = useState(false)

  const joystickTouchId = useRef<number | null>(null)
  const shootTouchId = useRef<number | null>(null)
  const cameraTouchId = useRef<number | null>(null)
  const lastCameraTouchPos = useRef({ x: 0, y: 0 })

  useEffect(() => {
    const checkMobile = () => {
      const hasTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0
      setIsMobile(hasTouch)
    }
    checkMobile()
    window.addEventListener("resize", checkMobile)
    return () => window.removeEventListener("resize", checkMobile)
  }, [])

  const handleJoystickTouch = (e: TouchEvent) => {
    if (!joystickRef.current) return

    const rect = joystickRef.current.getBoundingClientRect()
    const centerX = rect.left + rect.width / 2
    const centerY = rect.top + rect.height / 2
    const maxDistance = rect.width / 2

    for (let i = 0; i < e.touches.length; i++) {
      const touch = e.touches[i]
      const touchX = touch.clientX
      const touchY = touch.clientY

      if (touchX >= rect.left && touchX <= rect.right && touchY >= rect.top && touchY <= rect.bottom) {
        if (joystickTouchId.current === null) {
          joystickTouchId.current = touch.identifier
        }

        if (joystickTouchId.current === touch.identifier) {
          const deltaX = touchX - centerX
          const deltaY = touchY - centerY
          const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY)

          let normalizedX = deltaX / maxDistance
          let normalizedY = deltaY / maxDistance

          if (distance > maxDistance) {
            normalizedX = (deltaX / distance) * 1
            normalizedY = (deltaY / distance) * 1
          }

          setJoystickActive(true)
          setJoystickPosition({
            x: normalizedX * (maxDistance - 20),
            y: normalizedY * (maxDistance - 20),
          })
          onMove(normalizedX, normalizedY)
          e.preventDefault()
        }
      }
    }
  }

  const handleCameraTouch = (e: TouchEvent) => {
    if (!cameraAreaRef.current) return

    for (let i = 0; i < e.touches.length; i++) {
      const touch = e.touches[i]

      // Only use touches that aren't on controls
      if (
        joystickTouchId.current !== touch.identifier &&
        shootTouchId.current !== touch.identifier &&
        !isTouchOnControl(touch)
      ) {
        if (e.type === "touchstart") {
          cameraTouchId.current = touch.identifier
          lastCameraTouchPos.current = { x: touch.clientX, y: touch.clientY }
        } else if (e.type === "touchmove" && cameraTouchId.current === touch.identifier) {
          const deltaX = touch.clientX - lastCameraTouchPos.current.x
          const deltaY = touch.clientY - lastCameraTouchPos.current.y
          lastCameraTouchPos.current = { x: touch.clientX, y: touch.clientY }
          onCameraRotate(deltaX, deltaY)
          e.preventDefault()
        }
      }
    }
  }

  const isTouchOnControl = (touch: Touch): boolean => {
    const x = touch.clientX
    const y = touch.clientY
    const screenHeight = window.innerHeight
    const screenWidth = window.innerWidth

    // Check if touch is in bottom left (joystick) or bottom right (buttons) areas
    const bottomThreshold = screenHeight - 200
    const leftThreshold = 150
    const rightThreshold = screenWidth - 100

    return (y > bottomThreshold && x < leftThreshold) || (y > bottomThreshold - 100 && x > rightThreshold)
  }

  const handleTouchEnd = (e: TouchEvent) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i]
      if (joystickTouchId.current === touch.identifier) {
        joystickTouchId.current = null
        setJoystickActive(false)
        setJoystickPosition({ x: 0, y: 0 })
        onMove(0, 0)
      }
      if (shootTouchId.current === touch.identifier) {
        shootTouchId.current = null
        setIsShooting(false)
        onShoot(false)
      }
      if (cameraTouchId.current === touch.identifier) {
        cameraTouchId.current = null
      }
    }
  }

  const handleShootStart = (e: React.TouchEvent | React.MouseEvent) => {
    if ("touches" in e) {
      shootTouchId.current = e.touches[0].identifier
    }
    setIsShooting(true)
    onShoot(true)
  }

  const handleShootEnd = () => {
    shootTouchId.current = null
    setIsShooting(false)
    onShoot(false)
  }

  const handleAimStart = () => {
    setIsAiming(true)
    onAim(true)
  }

  const handleAimEnd = () => {
    setIsAiming(false)
    onAim(false)
  }

  if (!isMobile) return null

  return (
    <>
      <div ref={cameraAreaRef} className="pointer-events-auto fixed inset-0 z-40" style={{ touchAction: "none" }} />

      <div className="pointer-events-none fixed inset-0 z-50">
        <div className="absolute bottom-4 left-4 sm:bottom-6 sm:left-6">
          <div
            ref={joystickRef}
            className="pointer-events-auto relative size-24 rounded-full border-2 border-accent-cyan/40 bg-zinc-950/60 backdrop-blur-sm shadow-lg sm:size-28"
            style={{ touchAction: "none" }}
          >
            <div
              className={`absolute left-1/2 top-1/2 size-12 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-accent-cyan bg-accent-cyan/60 transition-all shadow-md ${
                joystickActive ? "scale-110" : "scale-100"
              }`}
              style={{
                transform: `translate(calc(-50% + ${joystickPosition.x}px), calc(-50% + ${joystickPosition.y}px))`,
              }}
            />
          </div>
        </div>

        <div className="absolute bottom-4 right-4 flex flex-col gap-2 sm:bottom-6 sm:right-6 sm:gap-3">
          <Button
            onTouchStart={handleShootStart}
            onTouchEnd={handleShootEnd}
            onMouseDown={handleShootStart}
            onMouseUp={handleShootEnd}
            size="icon"
            className={`pointer-events-auto size-16 rounded-full border-2 border-red-500/60 bg-red-600/70 backdrop-blur-sm shadow-lg transition-all hover:bg-red-500/80 sm:size-20 ${
              isShooting ? "scale-95 bg-red-500" : ""
            }`}
            style={{ touchAction: "none" }}
          >
            <Crosshair className="size-8 text-white drop-shadow-md sm:size-10" strokeWidth={2.5} />
          </Button>

          <Button
            onTouchStart={handleAimStart}
            onTouchEnd={handleAimEnd}
            onMouseDown={handleAimStart}
            onMouseUp={handleAimEnd}
            size="icon"
            className={`pointer-events-auto size-12 rounded-full border-2 border-blue-500/60 bg-blue-600/70 backdrop-blur-sm shadow-lg transition-all hover:bg-blue-500/80 sm:size-14 ${
              isAiming ? "scale-95 bg-blue-500" : ""
            }`}
            style={{ touchAction: "none" }}
          >
            <Crosshair className="size-5 text-white drop-shadow-md sm:size-6" strokeWidth={2.5} />
          </Button>
        </div>

        <div className="absolute bottom-28 right-4 sm:bottom-36 sm:right-6">
          <Button
            onTouchStart={onJump}
            onClick={onJump}
            size="icon"
            className="pointer-events-auto size-12 rounded-full border-2 border-accent-cyan/60 bg-accent-cyan/70 backdrop-blur-sm shadow-lg hover:bg-accent-cyan/80 sm:size-14"
            style={{ touchAction: "none" }}
          >
            <ArrowUp className="size-6 text-white drop-shadow-md sm:size-7" strokeWidth={2.5} />
          </Button>
        </div>
      </div>
    </>
  )
}
