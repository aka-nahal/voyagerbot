"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import CameraFeed from "@/components/camera-feed"
import ControlPad from "@/components/control-pad"
import EmergencyStop from "@/components/emergency-stop"
import ConnectionDebug from "@/components/connection-debug"
import { useRobotSocket } from "@/lib/robot-socket"

export default function RobotControlPage() {
  const { changeMode, sendAutoCommand, motorStatus, telemetry, connected, availableColors, currentColor, changeColor } = useRobotSocket()
  const [mode, setMode] = useState<"manual" | "autonomous" | "patrol">("manual")

  const handleModeChange = (newMode: "manual" | "autonomous" | "patrol") => {
    setMode(newMode)
    if (newMode === "manual") {
      changeMode("manual")
    } else if (newMode === "autonomous") {
      changeMode("auto")
      sendAutoCommand("start_following")
    }
  }

  return (
    <div className="px-4 py-4 md:p-6 space-y-4 md:space-y-6 md:ml-64">
      <div className="space-y-4 md:space-y-6">
        {/* Main Camera Feed */}
        <Card className="bg-neutral-900 border-neutral-700">
          <CardHeader className="pb-3 border-b border-neutral-700 px-4 py-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xs md:text-sm font-medium text-neutral-300 tracking-wider">
                CAMERA FEED
              </CardTitle>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                <span className="text-xs text-red-500">REC</span>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <CameraFeed />
          </CardContent>
        </Card>

        {/* Mode Selector */}
        <Card className="bg-neutral-900 border-neutral-700">
          <CardHeader className="pb-3 border-b border-neutral-700 px-4 py-3">
            <CardTitle className="text-xs md:text-sm font-medium text-neutral-300 tracking-wider">MODE</CardTitle>
          </CardHeader>
          <CardContent className="pt-3 px-4 py-4 space-y-2">
            {(["manual", "autonomous", "patrol"] as const).map((m) => (
              <Button
                key={m}
                onClick={() => handleModeChange(m)}
                disabled={!connected}
                className={`w-full text-sm py-2 h-auto ${
                  mode === m
                    ? "bg-orange-500 text-white hover:bg-orange-600"
                    : "bg-neutral-800 text-neutral-400 hover:bg-neutral-700"
                }`}
              >
                {m.toUpperCase()}
              </Button>
            ))}
          </CardContent>
        </Card>

        {/* Color Selector */}
        <Card className="bg-neutral-900 border-neutral-700">
          <CardHeader className="pb-3 border-b border-neutral-700 px-4 py-3">
            <CardTitle className="text-xs md:text-sm font-medium text-neutral-300 tracking-wider">TRACKING COLOR</CardTitle>
          </CardHeader>
          <CardContent className="pt-3 px-4 py-4">
            {availableColors.length > 0 ? (
              <div className="grid grid-cols-3 gap-2">
                {availableColors.map((color) => (
                  <Button
                    key={color.key}
                    onClick={() => changeColor(color.key)}
                    disabled={!connected}
                    className={`text-xs py-2 h-auto ${
                      currentColor === color.key
                        ? "bg-orange-500 text-white hover:bg-orange-600 border-2 border-orange-400"
                        : "bg-neutral-800 text-neutral-400 hover:bg-neutral-700 border-2 border-transparent"
                    }`}
                  >
                    <span className="mr-1">{color.emoji}</span>
                    {color.name}
                  </Button>
                ))}
              </div>
            ) : (
              <div className="text-xs text-neutral-500 text-center py-2">
                {connected ? "Loading colors..." : "Not connected"}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Emergency Stop */}
        <EmergencyStop />

        {/* System Status */}
        <Card className="bg-neutral-900 border-neutral-700">
          <CardHeader className="pb-3 border-b border-neutral-700 px-4 py-3">
            <CardTitle className="text-xs md:text-sm font-medium text-neutral-300 tracking-wider">STATUS</CardTitle>
          </CardHeader>
          <CardContent className="pt-3 px-4 py-4 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-neutral-500">MODE:</span>
              <span className="text-white font-mono uppercase">{mode}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">CONNECTION:</span>
              <span className={connected ? "text-green-500 font-mono" : "text-red-500 font-mono"}>
                {connected ? "CONNECTED" : "DISCONNECTED"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">MOTORS:</span>
              <span className={motorStatus?.enabled ? "text-green-500 font-mono" : "text-neutral-500 font-mono"}>
                {motorStatus?.enabled ? "ENABLED" : "DISABLED"}
              </span>
            </div>
            {motorStatus && (
              <div className="flex justify-between">
                <span className="text-neutral-500">SPEED:</span>
                <span className="text-white font-mono">
                  L:{motorStatus.left_speed} R:{motorStatus.right_speed}
                </span>
              </div>
            )}
            {telemetry && (
              <>
                <div className="flex justify-between">
                  <span className="text-neutral-500">CPU:</span>
                  <span className="text-white font-mono">{telemetry.cpu_usage.toFixed(1)}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">RAM:</span>
                  <span className="text-white font-mono">
                    {telemetry.ram_usage_mb.toFixed(0)}MB / {telemetry.ram_total_mb.toFixed(0)}MB ({telemetry.ram_percent.toFixed(1)}%)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">TEMP:</span>
                  <span className="text-white font-mono">{telemetry.cpu_temp.toFixed(1)}°C</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">PROCESSING FPS:</span>
                  <span className="text-white font-mono">{telemetry.fps_processing.toFixed(1)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">STREAMING FPS:</span>
                  <span className="text-white font-mono">{telemetry.fps_streaming.toFixed(1)}</span>
                </div>
                {telemetry.thermal_warning && (
                  <div className="flex justify-between">
                    <span className="text-neutral-500">THERMAL:</span>
                    <span className="text-red-500 font-mono">WARNING</span>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Control Pad */}
        <Card className="bg-neutral-900 border-neutral-700">
          <CardHeader className="pb-3 border-b border-neutral-700 px-4 py-3">
            <CardTitle className="text-xs md:text-sm font-medium text-neutral-300 tracking-wider">
              MOVEMENT CONTROL
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4 px-4 py-4">
            <ControlPad />
          </CardContent>
        </Card>
      </div>
      <ConnectionDebug />
    </div>
  )
}
