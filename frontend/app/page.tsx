"use client"

import { useState, useEffect } from "react"
import { Menu, Video, Gauge, Settings, Wifi as WiFi, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import RobotControlPage from "./robot-control/page"
import TelemetryPage from "./telemetry/page"
import SettingsPage from "./settings/page"
import { IpAddressDialog } from "@/components/ip-address-dialog"
import { getStoredIpAddress } from "@/lib/ip-storage"

export default function VogayerBotDashboard() {
  const [activeSection, setActiveSection] = useState("control")
  const [menuOpen, setMenuOpen] = useState(false)
  const [connectionStatus, setConnectionStatus] = useState("connected")
  const [showIpDialog, setShowIpDialog] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    // Check if IP address is stored on mount
    const storedIp = getStoredIpAddress()
    if (!storedIp) {
      setShowIpDialog(true)
    }
  }, [])

  const handleIpConnect = (ip: string) => {
    setShowIpDialog(false)
    // The socket will automatically reconnect with the new IP
    // Force a page reload to ensure everything reinitializes
    window.location.reload()
  }

  const navItems = [
    { id: "control", icon: Video, label: "CONTROL" },
    { id: "telemetry", icon: Gauge, label: "TELEMETRY" },
    { id: "settings", icon: Settings, label: "SETTINGS" },
  ]

  if (!mounted) {
    return null
  }

  return (
    <div className="flex flex-col h-dvh bg-black">
      <IpAddressDialog open={showIpDialog} onConnect={handleIpConnect} />
      <header className="bg-neutral-900 border-b border-neutral-700 px-4 py-3 flex items-center justify-between sticky top-0 z-40">
        <div className="flex-1">
          <h1 className="text-orange-500 font-bold text-base tracking-wider">VOGAYER</h1>
          <p className="text-neutral-500 text-xs">v1.0</p>
        </div>

        <div className="flex items-center gap-3">
          <div
            className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs ${
              connectionStatus === "connected" ? "text-green-500" : "text-red-500"
            }`}
          >
            <WiFi className="w-3 h-3" />
            <span className="hidden xs:inline">{connectionStatus}</span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMenuOpen(!menuOpen)}
            className="text-neutral-400 hover:text-orange-500 -mr-2"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </Button>
        </div>
      </header>

      {menuOpen && (
        <>
          <div className="bg-neutral-800 border-b border-neutral-700 p-4 space-y-3">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setActiveSection(item.id)
                  setMenuOpen(false)
                }}
                className={`w-full flex items-center gap-3 p-3 rounded transition-colors text-sm font-medium ${
                  activeSection === item.id
                    ? "bg-orange-500 text-white"
                    : "text-neutral-400 hover:text-white hover:bg-neutral-700"
                }`}
              >
                <item.icon className="w-5 h-5" />
                {item.label}
              </button>
            ))}
          </div>
          <div className="fixed inset-0 bg-black/30 z-10" onClick={() => setMenuOpen(false)} />
        </>
      )}

      <main className="flex-1 overflow-y-auto pb-20 md:pb-0">
        {activeSection === "control" && <RobotControlPage />}
        {activeSection === "telemetry" && <TelemetryPage />}
        {activeSection === "settings" && <SettingsPage />}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 bg-neutral-900 border-t border-neutral-700 flex md:hidden">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveSection(item.id)}
            className={`flex-1 flex flex-col items-center justify-center py-3 transition-colors ${
              activeSection === item.id ? "text-orange-500 bg-neutral-800" : "text-neutral-500 hover:text-neutral-300"
            }`}
          >
            <item.icon className="w-6 h-6" />
            <span className="text-xs mt-1 font-medium">{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="hidden md:flex md:fixed md:left-0 md:top-0 md:w-64 md:h-screen md:flex-col md:bg-neutral-900 md:border-r md:border-neutral-700">
        <div className="p-6">
          <h1 className="text-orange-500 font-bold text-lg tracking-wider mb-8">VOGAYER BOT</h1>
          <p className="text-neutral-500 text-xs mb-8">v1.0 INTERFACE</p>

          <nav className="space-y-2">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveSection(item.id)}
                className={`w-full flex items-center gap-3 p-3 rounded transition-colors ${
                  activeSection === item.id
                    ? "bg-orange-500 text-white"
                    : "text-neutral-400 hover:text-white hover:bg-neutral-800"
                }`}
              >
                <item.icon className="w-5 h-5" />
                <span className="text-sm font-medium">{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="mt-8 p-4 bg-neutral-800 border border-neutral-700 rounded">
            <div className="flex items-center gap-2 mb-2">
              <WiFi className={`w-4 h-4 ${connectionStatus === "connected" ? "text-green-500" : "text-red-500"}`} />
              <span className="text-xs text-white uppercase">{connectionStatus}</span>
            </div>
            <div className="text-xs text-neutral-500 space-y-1">
              <div>BATTERY: 87%</div>
              <div>SIGNAL: -45dB</div>
              <div>LATENCY: 23ms</div>
            </div>
          </div>
        </div>
      </div>

      <div className="hidden md:block md:ml-64" />
    </div>
  )
}
