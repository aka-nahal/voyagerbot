"use client"

import { useState } from "react"
import { AlertTriangle } from "lucide-react"
import { useRobotSocket } from "@/lib/robot-socket"

export default function EmergencyStop() {
  const { emergencyStop } = useRobotSocket()
  const [isStopped, setIsStopped] = useState(false)

  const handleClick = () => {
    const newState = !isStopped
    setIsStopped(newState)
    if (newState) {
      emergencyStop()
    }
  }

  return (
    <button
      onClick={handleClick}
      className={`w-full py-6 rounded-lg font-bold text-lg tracking-wider transition-all border-2 flex items-center justify-center gap-3 ${
        isStopped
          ? "bg-red-600 hover:bg-red-700 text-white border-red-500"
          : "bg-neutral-800 hover:bg-neutral-700 text-red-500 border-red-500/50"
      }`}
    >
      <AlertTriangle className="w-6 h-6" />
      {isStopped ? "SYSTEM STOPPED" : "EMERGENCY STOP"}
    </button>
  )
}
