# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

VoyagerBot is an autonomous robot control system running on Raspberry Pi 5 with a Next.js web frontend. The system features real-time video streaming, color-based object tracking, autonomous navigation with PID control, and AI-powered voice control via Google Gemini Live API.

**Architecture**: Python backend (Raspberry Pi 5) + Next.js frontend (web/mobile via Capacitor)

## Common Commands

### Backend (Python - Raspberry Pi)

```bash
# Start the robot backend (from backend/)
python3 main.py

# Install dependencies
pip3 install -r requirements.txt

# Test motors individually (from cli_control/)
python3 test_motors.py

# CLI motor control for debugging
python3 cli_motor_control.py
```

### Frontend (Next.js)

```bash
# Development server (from frontend/)
npm run dev                    # Runs on http://0.0.0.0:3000
npm run build                  # Production build
npm start                      # Production server

# Android app builds
npm run build:android          # Build and sync to Android
npm run android:sync           # Sync changes to Android
npm run android:open           # Open in Android Studio

# PowerShell build scripts (Windows)
./build-apk.ps1               # Automated APK build
./rebuild-apk.ps1             # Clean rebuild
./build-with-studio.ps1       # Build with Android Studio
```

## System Architecture

### Backend Structure (backend/)

The backend uses a **multi-threaded architecture** with separate threads for:
- **Processing Thread**: Camera → Tracking → Navigation → Motors (main control loop)
- **Streaming Thread**: JPEG encoding → WebSocket broadcast (15 FPS)
- **Telemetry Thread**: System metrics collection and broadcast

**Key Modules** (all in `modules/`):
- `camera.py`: Picamera2 video capture at 30 FPS (640x480), thread-safe frame access
- `tracking.py`: HSV-based color detection with 8 colors (orange, red, blue, green, yellow, purple, black, brown). Uses OpenCV for blob detection and distance estimation
- `navigation.py`: **State machine** (IDLE → SEARCHING → LOCKED → FOLLOWING → LOST → STOPPED) with dual PID controllers for centering and distance control. Features zone-based navigation and sideways movement detection
- `motors.py`: L298N motor driver interface via GPIO, PWM speed control, watchdog timer for safety
- `server.py`: FastAPI + Socket.IO server, handles WebSocket events and REST API endpoints
- `telemetry.py`: CPU temp/usage, RAM, FPS monitoring
- `main.py`: Main orchestrator coordinating all modules

**Configuration**: All tunable parameters in `config.py` (camera settings, HSV ranges, PID gains, GPIO pins, safety limits)

**Hardware Interface**:
- GPIO pins for L298N motor driver (BCM numbering)
- Picamera2 for RPi Camera Module v2/v3
- PWM at 1000 Hz for motor speed control

### Frontend Structure (frontend/)

Built with **Next.js 14 App Router** and TypeScript.

**Main Pages** (`app/`):
- `page.tsx`: Main dashboard with tab navigation (CONTROL, AI, TELEMETRY, SETTINGS)
- `robot-control/`: Manual control interface with live camera feed and joystick
- `ai/`: Voice assistant page with Gemini Live integration
- `telemetry/`: Real-time system metrics and charts
- `settings/`: IP configuration and connection testing

**Core Libraries** (`lib/`):
- `robot-socket.tsx`: Socket.IO client with React Context, manages WebSocket connection and all robot communication
- `gemini-live-service.ts`: Google Gemini Live API integration for voice commands, handles WebSocket connection to Gemini API
- `ai-audio-utils.ts`: Audio playback utilities for AI responses
- `robot-api.ts`: REST API client for backend endpoints
- `ip-storage.ts`: LocalStorage-based IP address management

**Custom Hooks** (`hooks/`):
- `useLiveAssistant.ts`: Voice assistant state management, speech recognition (Web Speech API), command execution, audio playback. **Complex state machine** handling Ready → Listening → Processing states with command queuing

**Components** (`components/`):
- Built on Shadcn UI + Radix UI
- `camera-feed.tsx`: Video display with detection overlays and grid
- `control-pad.tsx`: Touch/mouse joystick control

**Mobile**: Capacitor configured for Android builds with custom splash screens and icons

## Communication Protocol

### WebSocket Events (Socket.IO)

**Client → Server**:
- `manual_control`: `{command: 'forward'|'backward'|'left'|'right'|'stop', speed: number}`
- `mode_change`: `{mode: 'manual'|'auto'}`
- `auto_command`: `{action: 'start_following'|'stop'}`
- `emergency_stop`: Emergency stop trigger
- `change_color`: `{color: 'orange'|'red'|'blue'|...}`
- `settings_update`: Update system settings

**Server → Client**:
- `video_frame`: Base64 JPEG frames (15 FPS)
- `tracking_data`: Marker detection results (position, distance, confidence)
- `motor_status`: Current motor speeds and state
- `telemetry`: System metrics (CPU, RAM, FPS, temperature)
- `alert`: System alerts and warnings
- `color_changed`: Color change notifications

### REST API Endpoints

- `GET /api/status`: Current system status
- `GET /api/config`: All configuration parameters
- `GET /api/health`: Health check
- `GET /api/colors`: Available tracking colors with HSV ranges
- `POST /api/config`: Update configuration
- `POST /api/calibrate/distance`: Calibrate distance estimation

## Development Patterns

### PID Controller Tuning

The navigation system uses **two separate PID controllers**:

1. **Centering PID** (keeps marker centered horizontally):
   - Kp=0.8, Ki=0.0, Kd=0.1
   - Max output: 50% steering adjustment
   - Configured in `config.py`: `PID_CENTER_*`

2. **Distance PID** (maintains following distance):
   - Kp=0.5, Ki=0.0, Kd=0.05
   - Max output: 40% speed adjustment
   - Configured in `config.py`: `PID_DISTANCE_*`

When tuning PID values, adjust in `config.py` and restart backend.

### Navigation State Machine

The autonomous navigation follows this state flow:
```
IDLE → SEARCHING (rotating) → LOCKED (marker found) → FOLLOWING →
  ↓                                                        ↓
STOPPED ← emergency_stop                              LOST (marker missing)
```

State transitions in `modules/navigation.py:update()` method.

### Color Tracking Configuration

To add or modify tracking colors, edit `AVAILABLE_COLORS` in `config.py`:
```python
'color_name': {
    'hsv_min': [H, S, V],      # HSV minimum bounds
    'hsv_max': [H, S, V],      # HSV maximum bounds
    'display_name': 'Name',    # UI display name
    'emoji': '🟠'              # UI emoji
}
```

HSV ranges use OpenCV convention (H: 0-180, S: 0-255, V: 0-255).

### Voice Assistant Integration

The voice assistant (`hooks/useLiveAssistant.ts`) uses:
1. **Browser Web Speech API** for voice input
2. **Google Gemini Live API** for natural language understanding
3. **Robot command execution** via Socket.IO
4. **Text-to-speech** for audio responses

Commands are queued and executed sequentially. The assistant can:
- Control robot movement (forward, backward, left, right, stop)
- Switch modes (manual/autonomous)
- Change tracking colors
- Execute complex multi-step commands

**API Key**: Stored in `frontend/.env` as `NEXT_PUBLIC_GEMINI_API_KEY`

### IP Address Management

Frontend connects to Raspberry Pi backend via configurable IP:
- IP stored in browser LocalStorage (`lib/ip-storage.ts`)
- WebSocket: `ws://<IP>:8765`
- REST API: `http://<IP>:8000`
- Initial IP prompt on first load (Dialog in `app/page.tsx`)

## Testing & Debugging

### Backend Testing

**Camera test**:
```bash
rpicam-hello  # Verify camera works
```

**Motor testing** (from `cli_control/`):
```bash
python3 test_motors.py          # Individual motor tests
python3 cli_motor_control.py    # Interactive keyboard control
```

**Safety**: Always test motors in open space. Emergency stop kills all motors immediately.

### Frontend Testing

The frontend has no automated tests. Manual testing workflow:
1. Start backend on Raspberry Pi
2. Note the Pi's IP address
3. Start frontend dev server: `npm run dev`
4. Access at `http://localhost:3000`
5. Enter Pi IP in initial dialog
6. Test each section (Control, AI, Telemetry, Settings)

### Performance Monitoring

Target metrics (viewable in Telemetry page):
- **Camera capture**: 30 FPS
- **Video streaming**: 15 FPS
- **Processing latency**: <33ms per frame
- **CPU temperature**: <70°C
- **CPU usage**: <80%

## Hardware-Specific Notes

### GPIO Pin Mapping (L298N Motor Driver)
```
Left Motor:  EN=23, IN1=24, IN2=25
Right Motor: EN=17, IN1=27, IN2=22
```

**CRITICAL**: Common ground required between Raspberry Pi and L298N!

### Camera Configuration

Uses **Picamera2 library** (not legacy picamera). Camera must be enabled in `raspi-config`:
```bash
sudo raspi-config
# Interface Options → Camera → Enable
```

Capture resolution: 640x480 @ 30 FPS (RGB888)
Stream resolution: 480x320 @ 15 FPS (JPEG quality 65)

### Distance Estimation Calibration

Distance calculated using inverse square law from blob area:
```python
distance = sqrt(DISTANCE_CALIBRATION_FACTOR / blob_area)
```

To recalibrate:
1. Place marker at known distances (50cm, 100cm, 150cm, 200cm)
2. Record blob areas
3. Adjust `DISTANCE_CALIBRATION_FACTOR` in `config.py`
4. Or use `/api/calibrate/distance` endpoint

## Safety Features

- **Watchdog timer**: Motors stop after 0.5s without commands
- **Emergency stop**: Immediate halt via WebSocket event or button
- **Thermal protection**: CPU temp monitoring with warnings at 75°C
- **Connection timeout**: Auto-stop on client disconnect
- **Speed limits**: Manual mode 100%, autonomous mode 80%
- **Min safe distance**: Robot stops at 20cm from marker

## File Structure

```
voyagerbot/
├── backend/                  # Python backend (Raspberry Pi)
│   ├── main.py              # Main orchestrator
│   ├── config.py            # All configuration
│   ├── requirements.txt     # Python dependencies
│   └── modules/
│       ├── camera.py        # Picamera2 capture
│       ├── tracking.py      # OpenCV color detection
│       ├── navigation.py    # PID + state machine
│       ├── motors.py        # GPIO motor control
│       ├── server.py        # FastAPI + Socket.IO
│       └── telemetry.py     # System monitoring
├── frontend/                # Next.js web app
│   ├── app/                 # App Router pages
│   ├── components/          # React components (Shadcn UI)
│   ├── lib/                 # Core libraries
│   ├── hooks/               # React hooks
│   ├── android/             # Capacitor Android project
│   └── package.json
├── cli_control/             # Motor testing utilities
└── FEATURES_DOCUMENTATION.md  # Comprehensive feature docs
```
