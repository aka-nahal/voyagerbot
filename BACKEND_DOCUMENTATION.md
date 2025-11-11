# VoyagerBot Backend Documentation

## Table of Contents
1. [Overview](#overview)
2. [Technology Stack](#technology-stack)
3. [Architecture](#architecture)
4. [Installation & Setup](#installation--setup)
5. [Configuration](#configuration)
6. [Modules Documentation](#modules-documentation)
7. [API Reference](#api-reference)
8. [WebSocket Events](#websocket-events)
9. [Hardware Integration](#hardware-integration)
10. [Development Guide](#development-guide)

---

## Overview

VoyagerBot backend is a Python-based autonomous robot control system designed to run on Raspberry Pi 5. It provides real-time video streaming, color-based object tracking, autonomous navigation, and comprehensive telemetry monitoring. The backend uses a modular, multi-threaded architecture for optimal performance and maintainability.

### Key Features
- **Real-time Video Streaming**: 15 FPS JPEG streaming via WebSocket
- **Color-based Object Tracking**: OpenCV-powered marker detection with 8 color options
- **Autonomous Navigation**: PID-controlled following with state machine
- **Motor Control**: Differential drive with PWM speed control
- **Telemetry Monitoring**: CPU, RAM, temperature, and FPS metrics
- **WebSocket Communication**: Real-time bidirectional communication
- **REST API**: Configuration and status endpoints
- **Hardware Abstraction**: Works with or without physical hardware

---

## Technology Stack

### Core Technologies

| Technology | Version | Purpose |
|------------|---------|---------|
| **Python** | 3.9+ | Primary programming language |
| **FastAPI** | >=0.104.0 | Async web framework for REST API |
| **Uvicorn** | >=0.24.0 | ASGI server for FastAPI |
| **Socket.IO** | >=5.10.0 | WebSocket communication |
| **OpenCV** | >=4.8.0 | Computer vision and image processing |
| **NumPy** | >=1.24.0 | Numerical computing and array operations |

### Hardware Interface

| Library | Version | Purpose |
|---------|---------|---------|
| **Picamera2** | >=0.3.12 | Raspberry Pi camera interface |
| **RPi.GPIO** | >=0.7.1 | GPIO pin control for motors |

### System Monitoring

| Library | Version | Purpose |
|---------|---------|---------|
| **psutil** | >=5.9.0 | System and process monitoring |

### Utilities

| Library | Version | Purpose |
|---------|---------|---------|
| **python-dotenv** | >=1.0.0 | Environment variable management |
| **aiohttp** | >=3.9.0 | Async HTTP client/server |

### Complete Dependencies

See `backend/requirements.txt`:
```txt
# Camera
picamera2>=0.3.12

# Computer Vision
opencv-python>=4.8.0
numpy>=1.24.0

# Web Server
fastapi>=0.104.0
uvicorn>=0.24.0
python-socketio>=5.10.0
aiohttp>=3.9.0

# GPIO Control
RPi.GPIO>=0.7.1

# System Monitoring
psutil>=5.9.0

# Utilities
python-dotenv>=1.0.0
```

---

## Architecture

### System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                     Main Controller                          │
│                      (main.py)                               │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  RobotController - Orchestrates all components       │  │
│  │  • Processing Thread (30 FPS)                        │  │
│  │  • Streaming Thread (15 FPS)                         │  │
│  │  • Telemetry Thread (1 Hz)                           │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                            │
         ┌──────────────────┼──────────────────┐
         │                  │                  │
         ▼                  ▼                  ▼
┌─────────────────┐ ┌─────────────┐ ┌─────────────────┐
│ CameraCapture   │ │  Tracking   │ │   Navigation    │
│  (camera.py)    │ │ (tracking.py)│ │ (navigation.py) │
│                 │ │              │ │                 │
│ • Picamera2     │ │ • HSV color  │ │ • State Machine │
│ • 640x480@30fps │ │ • Blob detect│ │ • PID Control   │
│ • Thread-safe   │ │ • Distance   │ │ • Auto-follow   │
└─────────────────┘ └─────────────┘ └─────────────────┘
         │                  │                  │
         └──────────────────┼──────────────────┘
                            │
         ┌──────────────────┼──────────────────┐
         │                  │                  │
         ▼                  ▼                  ▼
┌─────────────────┐ ┌─────────────┐ ┌─────────────────┐
│ MotorController │ │   Server    │ │   Telemetry     │
│   (motors.py)   │ │ (server.py) │ │ (telemetry.py)  │
│                 │ │              │ │                 │
│ • L298N driver  │ │ • FastAPI    │ │ • CPU/RAM       │
│ • PWM control   │ │ • Socket.IO  │ │ • Temperature   │
│ • Watchdog      │ │ • REST API   │ │ • FPS metrics   │
└─────────────────┘ └─────────────┘ └─────────────────┘
         │                  │
         ▼                  ▼
┌─────────────────┐ ┌─────────────────────┐
│  GPIO Pins      │ │   Network           │
│  (Raspberry Pi) │ │   (WebSocket/HTTP)  │
└─────────────────┘ └─────────────────────┘
```

### Thread Architecture

The backend uses three main processing threads:

1. **Processing Thread** (30 FPS)
   - Captures frames from camera
   - Runs color tracking detection
   - Updates navigation controller
   - Sends motor commands
   - Queues frames for streaming

2. **Streaming Thread** (15 FPS)
   - Retrieves frames from queue
   - Encodes to JPEG
   - Broadcasts via WebSocket
   - Manages streaming FPS

3. **Telemetry Thread** (1 Hz)
   - Collects system metrics
   - Monitors CPU/RAM/temperature
   - Tracks FPS counters
   - Broadcasts telemetry data

### Data Flow

```
Camera → Processing Thread → Navigation → Motors
   │                              │
   └──→ Streaming Thread ─────────┴──→ WebSocket → Frontend
                                   │
Telemetry Thread ──────────────────┘
```

---

## Installation & Setup

### Prerequisites

- Raspberry Pi 5 (or 4 for testing)
- Raspberry Pi Camera Module v2 or v3
- L298N Motor Driver
- DC Motors (2x)
- Python 3.9 or higher
- Raspbian/Raspberry Pi OS (64-bit recommended)

### Hardware Setup

1. **Camera Connection**
   - Connect camera module to CSI port
   - Enable camera interface: `sudo raspi-config` → Interface Options → Camera

2. **Motor Driver Wiring**
   ```
   L298N → Raspberry Pi GPIO
   
   Left Motor:
     EN  → GPIO 23 (Pin 16)
     IN1 → GPIO 24 (Pin 18)
     IN2 → GPIO 25 (Pin 22)
   
   Right Motor:
     EN  → GPIO 17 (Pin 11)
     IN1 → GPIO 27 (Pin 13)
     IN2 → GPIO 22 (Pin 15)
   
   Power:
     12V → Motor power supply
     5V  → Raspberry Pi (if powering Pi from L298N)
     GND → Common ground
   ```

### Software Installation

1. **Clone Repository**
   ```bash
   git clone https://github.com/aka-nahal/voyagerbot.git
   cd voyagerbot/backend
   ```

2. **Create Virtual Environment**
   ```bash
   python3 -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. **Install Dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Enable Camera (Raspberry Pi)**
   ```bash
   sudo raspi-config
   # Navigate to Interface Options → Camera → Enable
   sudo reboot
   ```

5. **Test Camera**
   ```bash
   libcamera-hello  # Should show camera preview
   ```

### Running the Backend

1. **Standard Mode (with hardware)**
   ```bash
   cd /home/runner/work/voyagerbot/voyagerbot/backend
   python3 main.py
   ```

2. **Development Mode (without hardware)**
   - The system automatically detects missing hardware
   - Camera and motors will run in simulation mode
   - Full functionality available for testing

3. **View Logs**
   ```bash
   tail -f robot.log
   ```

### Verification

After starting the backend, you should see:
```
INFO - Initializing modules...
INFO - Camera initialized successfully
INFO - Motor controller initialized (simulation mode)
INFO - Tracking initialized with color: orange
INFO - Navigation controller initialized
INFO - Telemetry monitor initialized
INFO - Communication server initialized
INFO - Starting server on http://0.0.0.0:8000
INFO - WebSocket server on ws://0.0.0.0:8765
INFO - All systems operational
```

Access points:
- REST API: `http://<raspberry-pi-ip>:8000`
- WebSocket: `ws://<raspberry-pi-ip>:8765`
- Health Check: `http://<raspberry-pi-ip>:8000/api/health`

---

## Configuration

All configuration is centralized in `config.py`. No code changes needed for tuning.

### Camera Settings

```python
CAMERA_WIDTH = 640          # Capture resolution width
CAMERA_HEIGHT = 480         # Capture resolution height
CAMERA_FPS = 30            # Camera capture frame rate
STREAM_WIDTH = 480         # Streaming resolution width
STREAM_HEIGHT = 320        # Streaming resolution height
STREAM_FPS = 15           # WebSocket streaming FPS
JPEG_QUALITY = 65         # JPEG compression quality (1-100)
```

### Tracking Settings

```python
# Color definitions (HSV ranges)
AVAILABLE_COLORS = {
    'orange': {
        'hsv_min': [5, 150, 150],
        'hsv_max': [20, 255, 255],
        'display_name': 'Orange',
        'emoji': '🟠'
    },
    # ... 7 more colors (red, blue, green, yellow, purple, black, brown)
}

DEFAULT_TRACKING_COLOR = 'orange'
MIN_BLOB_AREA = 500              # Minimum valid marker size (pixels)
MAX_BLOB_AREA = 50000            # Maximum valid marker size (pixels)
MARKER_LOST_TIMEOUT = 3.0        # Seconds before marker considered lost
```

### Distance Estimation

```python
TARGET_DISTANCE_CM = 125         # Ideal following distance
MIN_SAFE_DISTANCE_CM = 20       # Stop threshold
MAX_TRACKING_DISTANCE_CM = 500  # Maximum detection range
DISTANCE_CALIBRATION_FACTOR = 15000  # Adjust based on calibration
KNOWN_MARKER_WIDTH_CM = 15      # Real-world marker width
```

### Motor Settings

```python
# GPIO Pins (match your wiring)
LEFT_EN = 23
LEFT_IN1 = 24
LEFT_IN2 = 25
RIGHT_EN = 17
RIGHT_IN1 = 27
RIGHT_IN2 = 22

# Motor Parameters
PWM_FREQUENCY = 1000           # PWM frequency in Hz
MAX_SPEED = 100               # Maximum duty cycle (%)
MIN_OPERATIONAL_SPEED = 30    # Minimum speed to overcome friction
ACCELERATION_RATE = 5         # Speed ramp rate
AUTO_MAX_SPEED = 80          # Speed limit in autonomous mode
```

### PID Tuning

```python
# Centering Controller (horizontal alignment)
PID_CENTER_KP = 0.8           # Proportional gain
PID_CENTER_KI = 0.0           # Integral gain
PID_CENTER_KD = 0.1           # Derivative gain
PID_CENTER_MAX_OUTPUT = 50    # Max steering adjustment

# Distance Controller (forward/backward)
PID_DISTANCE_KP = 0.5
PID_DISTANCE_KI = 0.0
PID_DISTANCE_KD = 0.05
PID_DISTANCE_MAX_OUTPUT = 40
```

### Navigation Settings

```python
SEARCH_ROTATION_SPEED = 30    # Rotation speed when searching
CENTER_DEADZONE = 30          # Ignore small centering errors (pixels)
DISTANCE_DEADZONE = 10        # Ignore small distance errors (cm)
```

### Network Settings

```python
WEBSOCKET_HOST = "0.0.0.0"    # Bind to all interfaces
WEBSOCKET_PORT = 8765         # WebSocket port
API_HOST = "0.0.0.0"
API_PORT = 8000              # REST API port
```

### Safety Settings

```python
WATCHDOG_TIMEOUT = 0.5        # Auto-stop if no command (seconds)
CONNECTION_TIMEOUT = 5.0      # Stop on disconnect (seconds)
THERMAL_LIMIT = 75.0         # CPU temperature limit (°C)
EMERGENCY_STOP_PRIORITY = True
```

### Telemetry Settings

```python
TELEMETRY_UPDATE_RATE = 1.0   # Update interval (seconds)
LOG_LEVEL = "INFO"           # DEBUG, INFO, WARNING, ERROR
LOG_FILE = "robot.log"
```

---

## Modules Documentation

### 1. Camera Module (`modules/camera.py`)

**Purpose**: Manages Raspberry Pi camera capture with thread-safe frame access.

#### Class: `CameraCapture`

**Initialization**
```python
camera = CameraCapture(width=640, height=480, fps=30)
camera.start()
```

**Methods**

| Method | Description | Returns |
|--------|-------------|---------|
| `start()` | Initialize camera and start capture thread | None |
| `get_frame()` | Get latest frame (thread-safe) | numpy.ndarray or None |
| `get_fps()` | Get current capture FPS | float |
| `stop()` | Stop camera and cleanup | None |

**Features**
- Automatic reconnection on camera failures
- Thread-safe frame buffering
- FPS monitoring
- RGB888 color format
- Graceful error handling

**Example Usage**
```python
from modules.camera import CameraCapture

# Initialize
camera = CameraCapture(640, 480, 30)
camera.start()

# Get frames
frame = camera.get_frame()
if frame is not None:
    print(f"Frame shape: {frame.shape}")
    print(f"Capture FPS: {camera.get_fps()}")

# Cleanup
camera.stop()
```

---

### 2. Color Tracking Module (`modules/tracking.py`)

**Purpose**: Detects and tracks colored objects using HSV color space.

#### Class: `ColorTracker`

**Initialization**
```python
tracker = ColorTracker(color='orange')
```

**Methods**

| Method | Parameters | Returns | Description |
|--------|------------|---------|-------------|
| `detect(frame)` | frame: numpy.ndarray | dict | Detect marker in frame |
| `set_color(color_name)` | color_name: str | None | Change tracking color |
| `get_current_color()` | - | str | Get active color name |

**Detection Result Format**
```python
{
    'marker_detected': True/False,
    'position': {'x': 320, 'y': 240},  # Pixel coordinates
    'distance_cm': 45.5,                # Estimated distance
    'confidence': 0.85,                 # Detection confidence (0-1)
    'blob_area': 5000,                  # Marker area in pixels
    'timestamp': 1234567890.123
}
```

**Detection Algorithm**
1. Convert BGR to HSV color space
2. Apply color threshold (in-range)
3. Morphological operations (open + close)
4. Find contours
5. Filter by area (MIN_BLOB_AREA to MAX_BLOB_AREA)
6. Calculate centroid using moments
7. Estimate distance from blob area

**Supported Colors**
- Orange 🟠
- Red 🔴
- Blue 🔵
- Green 🟢
- Yellow 🟡
- Purple 🟣
- Black ⚫
- Brown 🟤

**Example Usage**
```python
from modules.tracking import ColorTracker

tracker = ColorTracker('orange')

# Process frame
frame = camera.get_frame()
result = tracker.detect(frame)

if result['marker_detected']:
    print(f"Position: {result['position']}")
    print(f"Distance: {result['distance_cm']} cm")
    print(f"Confidence: {result['confidence']}")

# Change color
tracker.set_color('blue')
```

---

### 3. Motor Control Module (`modules/motors.py`)

**Purpose**: Controls DC motors via L298N H-bridge driver with PWM.

#### Class: `MotorController`

**Initialization**
```python
motors = MotorController()
motors.start()
```

**Methods**

| Method | Parameters | Returns | Description |
|--------|------------|---------|-------------|
| `set_speed(left, right)` | left: int, right: int (-100 to 100) | None | Set motor speeds |
| `stop()` | - | None | Stop all motors |
| `get_status()` | - | dict | Get current motor state |

**Speed Format**
- Range: -100 to 100
- Positive: Forward
- Negative: Backward
- 0: Stop

**Status Format**
```python
{
    'left_speed': 50,
    'right_speed': 50,
    'mode': 'manual',
    'timestamp': 1234567890.123
}
```

**Features**
- Differential drive control
- PWM speed control (1000 Hz)
- Speed ramping for smooth acceleration
- Watchdog timer (auto-stop on timeout)
- Simulation mode (works without hardware)
- Thread-safe operations

**GPIO Pin Configuration**
```python
Left Motor:  EN=23, IN1=24, IN2=25
Right Motor: EN=17, IN1=27, IN2=22
```

**Example Usage**
```python
from modules.motors import MotorController

motors = MotorController()

# Forward at 50% speed
motors.set_speed(50, 50)
time.sleep(2)

# Turn right (left forward, right backward)
motors.set_speed(50, -50)
time.sleep(1)

# Stop
motors.stop()
```

---

### 4. Navigation Controller (`modules/navigation.py`)

**Purpose**: Implements autonomous navigation with state machine and PID control.

#### Class: `NavigationController`

**Initialization**
```python
nav = NavigationController(motors, camera_width=640)
```

**Methods**

| Method | Parameters | Returns | Description |
|--------|------------|---------|-------------|
| `update(tracking_data)` | tracking_data: dict | None | Update navigation state |
| `set_mode(mode)` | mode: 'manual'/'auto' | None | Change navigation mode |
| `emergency_stop()` | - | None | Trigger emergency stop |
| `get_state()` | - | str | Get current state |

**Navigation Modes**
- `manual`: User controls motors directly
- `auto`: Autonomous tracking and following

**State Machine States**
1. **IDLE**: Ready, waiting for mode change
2. **SEARCHING**: Rotating to find marker
3. **LOCKED**: Marker detected, preparing to follow
4. **FOLLOWING**: Actively tracking marker
5. **LOST**: Marker lost, attempting reacquisition
6. **STOPPED**: Emergency stop state

**PID Controllers**
- **Centering PID**: Keeps marker centered horizontally
- **Distance PID**: Maintains target distance

**Zone-based Navigation**
- Left Zone: 0-40% of frame width
- Center Zone: 40-60% of frame width
- Right Zone: 60-100% of frame width

**Example Usage**
```python
from modules.navigation import NavigationController

nav = NavigationController(motors, 640)

# Enable autonomous mode
nav.set_mode('auto')

# Update with tracking data
while True:
    frame = camera.get_frame()
    tracking_data = tracker.detect(frame)
    nav.update(tracking_data)
    time.sleep(0.033)  # ~30 Hz
```

---

### 5. Telemetry Monitor (`modules/telemetry.py`)

**Purpose**: Monitors system metrics (CPU, RAM, temperature, FPS).

#### Class: `TelemetryMonitor`

**Initialization**
```python
telemetry = TelemetryMonitor()
```

**Methods**

| Method | Returns | Description |
|--------|---------|-------------|
| `collect_metrics()` | dict | Collect all system metrics |
| `get_cpu_temperature()` | float | Read CPU temperature |
| `record_processing_frame()` | None | Track processing FPS |
| `record_streaming_frame()` | None | Track streaming FPS |

**Metrics Format**
```python
{
    'cpu_temp': 45.2,              # °C
    'cpu_usage': 25.5,             # %
    'ram_usage_mb': 512.3,         # MB used
    'ram_total_mb': 2048.0,        # MB total
    'ram_percent': 25.0,           # % used
    'fps_processing': 28.5,        # Processing FPS
    'fps_streaming': 14.2,         # Streaming FPS
    'uptime_seconds': 3600.0,      # System uptime
    'thermal_warning': False,       # CPU temp warning
    'network_bytes_sent': 1048576, # Total bytes sent
    'network_bytes_recv': 524288,  # Total bytes received
    'timestamp': 1234567890.123
}
```

**Example Usage**
```python
from modules.telemetry import TelemetryMonitor

telemetry = TelemetryMonitor()

# Collect metrics
metrics = telemetry.collect_metrics()
print(f"CPU: {metrics['cpu_usage']}%")
print(f"Temp: {metrics['cpu_temp']}°C")
print(f"RAM: {metrics['ram_usage_mb']} MB")
print(f"Processing FPS: {metrics['fps_processing']}")
```

---

### 6. Communication Server (`modules/server.py`)

**Purpose**: Provides WebSocket and REST API communication.

#### Class: `CommunicationServer`

**Initialization**
```python
server = CommunicationServer()
await server.start()
```

**Features**
- FastAPI REST API
- Socket.IO WebSocket server
- CORS support
- Client connection tracking
- Async message processing

**REST Endpoints**: See [API Reference](#api-reference) section

**WebSocket Events**: See [WebSocket Events](#websocket-events) section

---

## API Reference

### REST API Endpoints

Base URL: `http://<raspberry-pi-ip>:8000`

#### GET `/api/health`
Health check endpoint.

**Response**
```json
{
  "status": "operational",
  "uptime": 3600.5,
  "timestamp": 1234567890.123
}
```

---

#### GET `/api/status`
Get current system status.

**Response**
```json
{
  "navigation": {
    "mode": "manual",
    "state": "idle"
  },
  "tracking": {
    "color": "orange",
    "color_display": "Orange 🟠"
  },
  "clients_connected": 2,
  "motors": {
    "left_speed": 0,
    "right_speed": 0
  },
  "telemetry": {
    "cpu_temp": 45.2,
    "cpu_usage": 25.5,
    "ram_usage_mb": 512.3
  }
}
```

---

#### GET `/api/config`
Get all configuration parameters.

**Response**
```json
{
  "camera": {
    "width": 640,
    "height": 480,
    "fps": 30,
    "stream_width": 480,
    "stream_height": 320,
    "stream_fps": 15
  },
  "tracking": {
    "current_color": "orange",
    "min_blob_area": 500,
    "max_blob_area": 50000,
    "available_colors": ["orange", "red", "blue", ...]
  },
  "motors": {
    "max_speed": 100,
    "auto_max_speed": 80,
    "pwm_frequency": 1000
  },
  "pid": {
    "center_kp": 0.8,
    "center_ki": 0.0,
    "center_kd": 0.1,
    "distance_kp": 0.5,
    "distance_ki": 0.0,
    "distance_kd": 0.05
  }
}
```

---

#### GET `/api/colors`
Get available tracking colors.

**Response**
```json
{
  "colors": {
    "orange": {
      "hsv_min": [5, 150, 150],
      "hsv_max": [20, 255, 255],
      "display_name": "Orange",
      "emoji": "🟠"
    },
    "red": { ... },
    "blue": { ... }
  },
  "current": "orange"
}
```

---

#### POST `/api/config`
Update configuration (implementation required).

**Request Body**
```json
{
  "camera_fps": 30,
  "stream_fps": 15,
  "pid_center_kp": 0.8
}
```

---

#### POST `/api/calibrate/distance`
Calibrate distance estimation.

**Request Body**
```json
{
  "known_distance_cm": 50,
  "measured_blob_area": 5000
}
```

**Response**
```json
{
  "status": "success",
  "new_calibration_factor": 15000,
  "message": "Distance calibration updated"
}
```

---

## WebSocket Events

WebSocket URL: `ws://<raspberry-pi-ip>:8765`

### Client → Server Events

#### `manual_control`
Send manual movement commands.

**Payload**
```json
{
  "direction": "forward",  // forward, backward, left, right, stop
  "speed": 50              // 0-100
}
```

---

#### `mode_change`
Switch between manual and autonomous modes.

**Payload**
```json
{
  "mode": "auto"  // manual, auto
}
```

---

#### `auto_command`
Commands in autonomous mode.

**Payload**
```json
{
  "command": "start"  // start, stop
}
```

---

#### `emergency_stop`
Trigger immediate stop.

**Payload**
```json
{
  "confirm": true
}
```

---

#### `change_color`
Change tracking color.

**Payload**
```json
{
  "color": "blue"  // orange, red, blue, green, yellow, purple, black, brown
}
```

---

#### `settings_update`
Update system settings.

**Payload**
```json
{
  "setting": "pid_center_kp",
  "value": 0.9
}
```

---

### Server → Client Events

#### `connected`
Connection confirmation.

**Payload**
```json
{
  "message": "Connected to VoyagerBot",
  "client_id": "abc123",
  "timestamp": 1234567890.123
}
```

---

#### `video_frame`
JPEG-encoded video frame.

**Payload**
```json
{
  "data": "base64_encoded_jpeg_string",
  "timestamp": 1234567890.123,
  "frame_number": 12345
}
```

---

#### `tracking_data`
Marker detection information.

**Payload**
```json
{
  "marker_detected": true,
  "position": {"x": 320, "y": 240},
  "distance_cm": 45.5,
  "confidence": 0.85,
  "blob_area": 5000,
  "timestamp": 1234567890.123
}
```

---

#### `motor_status`
Current motor state.

**Payload**
```json
{
  "left_speed": 50,
  "right_speed": 50,
  "mode": "manual",
  "state": "idle",
  "timestamp": 1234567890.123
}
```

---

#### `telemetry`
System metrics.

**Payload**
```json
{
  "cpu_temp": 45.2,
  "cpu_usage": 25.5,
  "ram_usage_mb": 512.3,
  "ram_total_mb": 2048.0,
  "ram_percent": 25.0,
  "fps_processing": 28.5,
  "fps_streaming": 14.2,
  "uptime_seconds": 3600.0,
  "thermal_warning": false,
  "timestamp": 1234567890.123
}
```

---

#### `alert`
System alerts and warnings.

**Payload**
```json
{
  "level": "warning",  // info, warning, error
  "message": "CPU temperature high",
  "timestamp": 1234567890.123
}
```

---

#### `mode_changed`
Mode change notification.

**Payload**
```json
{
  "mode": "auto",
  "previous_mode": "manual",
  "timestamp": 1234567890.123
}
```

---

#### `color_changed`
Color change broadcast.

**Payload**
```json
{
  "color": "blue",
  "display_name": "Blue 🔵",
  "timestamp": 1234567890.123
}
```

---

## Hardware Integration

### Raspberry Pi 5

**Specifications**
- CPU: 2.4GHz quad-core ARM Cortex-A76
- RAM: 4GB or 8GB LPDDR4X
- GPIO: 40-pin header, BCM numbering
- Camera: 2-lane MIPI CSI connector
- Power: 5V/5A USB-C (27W recommended)

**GPIO Pin Numbering**
Uses BCM (Broadcom) numbering, not physical pin numbers.

### Camera Module

**Supported Cameras**
- Raspberry Pi Camera Module v2 (8MP)
- Raspberry Pi Camera Module v3 (12MP)
- Other Picamera2-compatible cameras

**Connection**
- Connect to CSI port (ribbon cable)
- Enable via `raspi-config`
- Test with `libcamera-hello`

### L298N Motor Driver

**Specifications**
- Logic Voltage: 5V
- Motor Voltage: 5-35V (typically 12V)
- Max Current: 2A per channel
- Dual H-bridge for 2 motors

**Pin Connections**

| L298N Pin | Raspberry Pi | Purpose |
|-----------|--------------|---------|
| IN1 (Left) | GPIO 24 | Motor direction |
| IN2 (Left) | GPIO 25 | Motor direction |
| EN (Left) | GPIO 23 | Speed (PWM) |
| IN1 (Right) | GPIO 27 | Motor direction |
| IN2 (Right) | GPIO 22 | Motor direction |
| EN (Right) | GPIO 17 | Speed (PWM) |
| 12V | Power supply | Motor power |
| 5V | Raspberry Pi | Logic power |
| GND | Common ground | Ground |

**Motor Connections**
- OUT1, OUT2: Left motor
- OUT3, OUT4: Right motor

### Power Supply

**Recommended Setup**
- Raspberry Pi: 5V/5A USB-C power supply
- Motors: 12V battery or power supply (2A minimum)
- Common ground between Pi and motor power

**Warning**: Do not power Raspberry Pi from L298N 5V output under heavy load.

---

## Development Guide

### Adding New Features

#### Adding a New Tracking Color

1. Edit `config.py`:
```python
AVAILABLE_COLORS['pink'] = {
    'hsv_min': [140, 100, 100],
    'hsv_max': [170, 255, 255],
    'display_name': 'Pink',
    'emoji': '🩷'
}
```

2. No code changes needed - system will automatically detect new color.

#### Tuning PID Controllers

1. Adjust in `config.py`:
```python
# Increase responsiveness
PID_CENTER_KP = 1.0  # More aggressive centering

# Reduce oscillation
PID_CENTER_KD = 0.2  # More damping
```

2. Test in autonomous mode
3. Iterate until desired behavior achieved

#### Adding New API Endpoints

1. Edit `modules/server.py`:
```python
@app.get("/api/my-endpoint")
async def my_endpoint():
    return {"data": "value"}
```

2. Restart backend
3. Access at `http://<pi-ip>:8000/api/my-endpoint`

### Debugging

#### Enable Debug Logging

Edit `config.py`:
```python
LOG_LEVEL = "DEBUG"
```

#### View Real-time Logs
```bash
tail -f robot.log
```

#### Test Individual Modules

**Camera Test**
```python
from modules.camera import CameraCapture
camera = CameraCapture(640, 480, 30)
camera.start()
frame = camera.get_frame()
print(f"Frame shape: {frame.shape if frame is not None else 'None'}")
camera.stop()
```

**Motor Test**
```python
from modules.motors import MotorController
motors = MotorController()
motors.set_speed(30, 30)  # Slow forward
time.sleep(2)
motors.stop()
```

**Tracking Test**
```python
from modules.tracking import ColorTracker
import cv2

tracker = ColorTracker('orange')
frame = cv2.imread('test_image.jpg')
result = tracker.detect(frame)
print(result)
```

### Performance Optimization

#### Reduce CPU Usage
```python
# Lower camera resolution
CAMERA_WIDTH = 480
CAMERA_HEIGHT = 320

# Reduce streaming FPS
STREAM_FPS = 10

# Lower JPEG quality
JPEG_QUALITY = 50
```

#### Reduce Network Bandwidth
```python
# Smaller stream resolution
STREAM_WIDTH = 320
STREAM_HEIGHT = 240

# Lower quality
JPEG_QUALITY = 40
```

### Testing Without Hardware

The backend automatically detects missing hardware:
- Camera: Uses dummy frames
- Motors: Simulates motor control
- GPIO: Skips GPIO operations

This allows full development and testing on any machine.

### Common Issues

#### Camera Not Found
```bash
# Check camera detection
libcamera-hello

# Enable camera interface
sudo raspi-config

# Restart
sudo reboot
```

#### GPIO Permission Denied
```bash
# Add user to gpio group
sudo usermod -a -G gpio $USER

# Re-login or reboot
```

#### High CPU Temperature
- Lower camera FPS
- Reduce processing resolution
- Add heatsink/fan
- Check `THERMAL_LIMIT` in config

#### Motors Not Responding
- Check wiring
- Verify GPIO pins in config
- Test with `cli_control/test_motors.py`
- Check motor power supply

---

## License

This project is licensed under the terms specified in the LICENSE file.

---

## Support

For issues and questions:
- GitHub Issues: https://github.com/aka-nahal/voyagerbot/issues
- Documentation: See FEATURES_DOCUMENTATION.md

---

**Last Updated**: November 2025  
**Version**: 1.0  
**Platform**: Raspberry Pi 5 + Python 3.9+
