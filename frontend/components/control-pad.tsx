"use client"

import { useState, useEffect, useRef } from "react"
import { ChevronUp, ChevronDown, ChevronLeft, ChevronRight, RotateCw, RotateCcw } from "lucide-react"
import { useRobotSocket } from "@/lib/robot-socket"

export default function ControlPad() {
  const { sendManualControl, connected, socket } = useRobotSocket()
  const [movement, setMovement] = useState({ x: 0, y: 0 })
  const [rotation, setRotation] = useState(0)
  const [speed, setSpeed] = useState(75)
  const currentCommandRef = useRef<'forward' | 'backward' | 'left' | 'right' | 'stop'>('stop')
  const repeatIntervalRef = useRef<NodeJS.Timeout | null>(null)

  // Cleanup interval on unmount
  useEffect(() => {
    return () => {
      if (repeatIntervalRef.current) {
        clearInterval(repeatIntervalRef.current)
      }
    }
  }, [])

  const startRepeatingCommand = (command: 'forward' | 'backward' | 'left' | 'right' | 'stop') => {
    // Clear any existing interval
    if (repeatIntervalRef.current) {
      clearInterval(repeatIntervalRef.current)
    }
    
    // Set current command
    currentCommandRef.current = command
    
    // Send immediately
    sendManualControl(command, speed)
    
    // Only repeat if not stop (watchdog timeout is 0.5s, so send every 300ms)
    if (command !== 'stop' && connected && socket) {
      repeatIntervalRef.current = setInterval(() => {
        if (currentCommandRef.current === command) {
          sendManualControl(command, speed)
        }
      }, 300)
    }
  }

  const stopRepeatingCommand = () => {
    if (repeatIntervalRef.current) {
      clearInterval(repeatIntervalRef.current)
      repeatIntervalRef.current = null
    }
    currentCommandRef.current = 'stop'
    sendManualControl('stop', speed)
  }

  const handleMovement = (dx: number, dy: number) => {
    setMovement({ x: dx, y: dy })
    
    if (!connected || !socket) {
      console.warn('Cannot send movement command - not connected')
      return
    }
    
    let command: 'forward' | 'backward' | 'left' | 'right' | 'stop' = 'stop'
    
    if (dx === 0 && dy === 0) {
      command = 'stop'
      stopRepeatingCommand()
    } else if (dy > 0 && dx === 0) {
      command = 'forward'
      startRepeatingCommand(command)
    } else if (dy < 0 && dx === 0) {
      command = 'backward'
      startRepeatingCommand(command)
    } else if (dx < 0 && dy === 0) {
      command = 'left'
      startRepeatingCommand(command)
    } else if (dx > 0 && dy === 0) {
      command = 'right'
      startRepeatingCommand(command)
    } else if (dy > 0) {
      // Forward priority for diagonals
      command = 'forward'
      startRepeatingCommand(command)
    } else if (dy < 0) {
      // Backward priority for diagonals
      command = 'backward'
      startRepeatingCommand(command)
    }
  }

  const handleRotation = (direction: 'left' | 'right' | 'stop') => {
    if (!connected || !socket) {
      console.warn('Cannot send rotation command - not connected')
      return
    }
    
    if (direction === 'stop') {
      setRotation(0)
      stopRepeatingCommand()
    } else if (direction === 'left') {
      setRotation((prev) => Math.max(-360, prev - 15))
      startRepeatingCommand('left')
    } else if (direction === 'right') {
      setRotation((prev) => Math.min(360, prev + 15))
      startRepeatingCommand('right')
    }
  }

  return (
    <div className="flex flex-col items-center gap-8">
      {!connected && (
        <div className="bg-red-500/20 border border-red-500 text-red-500 px-4 py-2 rounded text-xs font-mono">
          ⚠️ NOT CONNECTED - Controls disabled
        </div>
      )}
      {/* Movement Control */}
      <div className="flex flex-col items-center gap-4">
        <div className="text-xs text-neutral-500 uppercase tracking-wider mb-2">MOVEMENT</div>
        <div className="grid grid-cols-3 gap-4">
          <div></div>
          <button
            onClick={() => handleMovement(0, 1)}
            onMouseDown={() => handleMovement(0, 1)}
            onMouseUp={() => handleMovement(0, 0)}
            onMouseLeave={() => handleMovement(0, 0)}
            disabled={!connected}
            className="w-12 h-12 bg-orange-500 hover:bg-orange-600 active:bg-orange-700 disabled:bg-neutral-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded flex items-center justify-center transition-colors"
          >
            <ChevronUp className="w-6 h-6" />
          </button>
          <div></div>

          <button
            onClick={() => handleMovement(-1, 0)}
            onMouseDown={() => handleMovement(-1, 0)}
            onMouseUp={() => handleMovement(0, 0)}
            onMouseLeave={() => handleMovement(0, 0)}
            disabled={!connected}
            className="w-12 h-12 bg-orange-500 hover:bg-orange-600 active:bg-orange-700 disabled:bg-neutral-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded flex items-center justify-center transition-colors"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <button
            onClick={() => handleMovement(0, 0)}
            disabled={!connected}
            className="w-12 h-12 bg-neutral-700 hover:bg-neutral-600 active:bg-neutral-500 disabled:opacity-50 disabled:cursor-not-allowed text-neutral-400 rounded flex items-center justify-center transition-colors font-mono text-xs"
          >
            STOP
          </button>
          <button
            onClick={() => handleMovement(1, 0)}
            onMouseDown={() => handleMovement(1, 0)}
            onMouseUp={() => handleMovement(0, 0)}
            onMouseLeave={() => handleMovement(0, 0)}
            disabled={!connected}
            className="w-12 h-12 bg-orange-500 hover:bg-orange-600 active:bg-orange-700 disabled:bg-neutral-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded flex items-center justify-center transition-colors"
          >
            <ChevronRight className="w-6 h-6" />
          </button>

          <div></div>
          <button
            onClick={() => handleMovement(0, -1)}
            onMouseDown={() => handleMovement(0, -1)}
            onMouseUp={() => handleMovement(0, 0)}
            onMouseLeave={() => handleMovement(0, 0)}
            disabled={!connected}
            className="w-12 h-12 bg-orange-500 hover:bg-orange-600 active:bg-orange-700 disabled:bg-neutral-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded flex items-center justify-center transition-colors"
          >
            <ChevronDown className="w-6 h-6" />
          </button>
          <div></div>
        </div>
      </div>

      {/* Rotation Control */}
      <div className="flex flex-col items-center gap-4">
        <div className="text-xs text-neutral-500 uppercase tracking-wider mb-2">ROTATION</div>
        <div className="flex gap-4">
          <button
            onClick={() => handleRotation('left')}
            onMouseDown={() => handleRotation('left')}
            onMouseUp={() => handleRotation('stop')}
            onMouseLeave={() => handleRotation('stop')}
            disabled={!connected}
            className="w-12 h-12 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:bg-neutral-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded flex items-center justify-center transition-colors"
          >
            <RotateCcw className="w-6 h-6" />
          </button>
          <button
            onClick={() => handleRotation('stop')}
            disabled={!connected}
            className="w-12 h-12 bg-neutral-700 hover:bg-neutral-600 disabled:opacity-50 disabled:cursor-not-allowed text-neutral-400 rounded flex items-center justify-center transition-colors font-mono text-sm"
          >
            {rotation}°
          </button>
          <button
            onClick={() => handleRotation('right')}
            onMouseDown={() => handleRotation('right')}
            onMouseUp={() => handleRotation('stop')}
            onMouseLeave={() => handleRotation('stop')}
            disabled={!connected}
            className="w-12 h-12 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:bg-neutral-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded flex items-center justify-center transition-colors"
          >
            <RotateCw className="w-6 h-6" />
          </button>
        </div>
      </div>

      {/* Speed Control */}
      <div className="flex flex-col items-center gap-2">
        <div className="text-xs text-neutral-500 uppercase tracking-wider">SPEED</div>
        <div className="flex gap-2 items-center">
          <button
            onClick={() => setSpeed(Math.max(30, speed - 10))}
            className="w-8 h-8 bg-neutral-700 hover:bg-neutral-600 text-neutral-400 rounded text-xs"
          >
            -
          </button>
          <div className="w-16 text-center font-mono text-sm text-white">{speed}%</div>
          <button
            onClick={() => setSpeed(Math.min(100, speed + 10))}
            className="w-8 h-8 bg-neutral-700 hover:bg-neutral-600 text-neutral-400 rounded text-xs"
          >
            +
          </button>
        </div>
      </div>

      {/* Current Movement Display */}
      <div className="bg-neutral-800 border border-neutral-700 p-4 rounded w-full max-w-xs">
        <div className="text-xs text-neutral-500 uppercase mb-3 tracking-wider">CURRENT COMMAND</div>
        <div className="space-y-2 font-mono text-sm">
          <div className="flex justify-between">
            <span className="text-neutral-400">FORWARD:</span>
            <span className={movement.y > 0 ? "text-green-500" : "text-neutral-500"}>
              {movement.y > 0 ? "YES" : "NO"}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-neutral-400">BACKWARD:</span>
            <span className={movement.y < 0 ? "text-green-500" : "text-neutral-500"}>
              {movement.y < 0 ? "YES" : "NO"}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-neutral-400">LEFT:</span>
            <span className={movement.x < 0 ? "text-green-500" : "text-neutral-500"}>
              {movement.x < 0 ? "YES" : "NO"}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-neutral-400">RIGHT:</span>
            <span className={movement.x > 0 ? "text-green-500" : "text-neutral-500"}>
              {movement.x > 0 ? "YES" : "NO"}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-neutral-400">SPEED:</span>
            <span className="text-orange-500">{speed}%</span>
          </div>
          <div className="flex justify-between">
            <span className="text-neutral-400">ROTATION:</span>
            <span className="text-blue-500">{rotation}°</span>
          </div>
        </div>
      </div>
    </div>
  )
}
