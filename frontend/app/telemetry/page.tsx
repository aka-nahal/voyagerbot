"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useRobotSocket } from "@/lib/robot-socket"

export default function TelemetryPage() {
  const { telemetry, motorStatus, connected } = useRobotSocket()

  const metrics = [
    {
      label: "CPU",
      value: telemetry ? `${telemetry.cpu_usage.toFixed(1)}%` : "0%",
      color: telemetry && telemetry.cpu_usage > 80 ? "text-red-500" : "text-green-500",
    },
    {
      label: "RAM",
      value: telemetry ? `${telemetry.ram_usage_mb.toFixed(0)}MB` : "0MB",
      color: "text-blue-500",
    },
    {
      label: "CONNECTION",
      value: connected ? "ONLINE" : "OFFLINE",
      color: connected ? "text-green-500" : "text-red-500",
    },
    {
      label: "FPS",
      value: telemetry ? telemetry.fps_processing.toFixed(0) : "0",
      color: "text-orange-500",
    },
  ]

  const sensors = [
    {
      name: "TEMP",
      value: telemetry ? `${telemetry.cpu_temp.toFixed(1)}°C` : "0°C",
      status: telemetry && telemetry.cpu_temp > 70 ? "warning" : "normal",
    },
    {
      name: "RAM TOTAL",
      value: telemetry ? `${telemetry.ram_total_mb.toFixed(0)}MB` : "0MB",
      status: "normal",
    },
    {
      name: "RAM %",
      value: telemetry ? `${telemetry.ram_percent.toFixed(1)}%` : "0%",
      status: telemetry && telemetry.ram_percent > 80 ? "warning" : "normal",
    },
    {
      name: "STREAM FPS",
      value: telemetry ? telemetry.fps_streaming.toFixed(1) : "0",
      status: telemetry && telemetry.fps_streaming > 10 ? "normal" : "warning",
    },
    {
      name: "MOTOR L",
      value: motorStatus ? `${motorStatus.left_speed}%` : "0%",
      status: motorStatus?.enabled ? "normal" : "warning",
    },
    {
      name: "MOTOR R",
      value: motorStatus ? `${motorStatus.right_speed}%` : "0%",
      status: motorStatus?.enabled ? "normal" : "warning",
    },
  ]

  return (
    <div className="px-4 py-4 md:p-6 space-y-4 md:space-y-6 md:ml-64">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-6">
        {metrics.map((metric, i) => (
          <Card key={i} className="bg-neutral-900 border-neutral-700">
            <CardHeader className="pb-2 border-b border-neutral-700 px-3 md:px-4 py-2 md:py-3">
              <CardTitle className="text-xs font-medium text-neutral-400 tracking-wider uppercase">
                {metric.label}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-2 px-3 md:px-4 py-3 md:py-4">
              <div className={`text-lg md:text-2xl font-bold font-mono ${metric.color}`}>{metric.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Performance Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
        {[
          { title: "CPU HISTORY", color: "#3b82f6" },
          { title: "MEMORY HISTORY", color: "#f59e0b" },
        ].map((chart, i) => (
          <Card key={i} className="bg-neutral-900 border-neutral-700">
            <CardHeader className="pb-3 border-b border-neutral-700 px-4 py-3">
              <CardTitle className="text-xs md:text-sm font-medium text-neutral-300 tracking-wider">
                {chart.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 px-4 py-4">
              <div className="h-32 md:h-48 relative">
                <div className="absolute inset-0 grid grid-cols-8 grid-rows-6 opacity-20">
                  {Array.from({ length: 48 }).map((_, i) => (
                    <div key={i} className="border border-neutral-700"></div>
                  ))}
                </div>
                <svg className="absolute inset-0 w-full h-full">
                  <polyline
                    points="0,100 50,85 100,95 150,80 200,75 250,90 300,80 350,100"
                    fill="none"
                    stroke={chart.color}
                    strokeWidth="2"
                  />
                </svg>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Sensor Data */}
      <Card className="bg-neutral-900 border-neutral-700">
        <CardHeader className="pb-3 border-b border-neutral-700 px-4 py-3">
          <CardTitle className="text-xs md:text-sm font-medium text-neutral-300 tracking-wider">SENSORS</CardTitle>
        </CardHeader>
        <CardContent className="pt-4 px-4 py-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
            {sensors.map((sensor, i) => (
              <div key={i} className="bg-neutral-800 border border-neutral-700 p-3 rounded">
                <div className="text-xs text-neutral-500 uppercase mb-2">{sensor.name}</div>
                <div className="text-sm md:text-base font-mono text-white mb-2">{sensor.value}</div>
                <div className={`text-xs ${sensor.status === "normal" ? "text-green-500" : "text-yellow-500"}`}>
                  {sensor.status.toUpperCase()}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
