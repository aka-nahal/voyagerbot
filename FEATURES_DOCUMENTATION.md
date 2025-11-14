# VoyagerBot - Comprehensive Feature Documentation

## Executive Summary

VoyagerBot is an advanced autonomous robot control system built on Raspberry Pi 5, featuring real-time video streaming, color-based object tracking, autonomous navigation, and AI-powered voice control. The system consists of a Python-based backend running on Raspberry Pi hardware and a modern Next.js frontend application accessible via web browsers and mobile devices.

---

## Table of Contents

1. [System Architecture](#system-architecture)
2. [Backend Features](#backend-features)
3. [Frontend Features](#frontend-features)
4. [Communication Protocol](#communication-protocol)
5. [Hardware Integration](#hardware-integration)
6. [Technical Specifications](#technical-specifications)

---

## System Architecture

### Overview
VoyagerBot employs a modular, multi-threaded architecture with clear separation between hardware control, computer vision, navigation, and communication layers.

### Component Diagram
```
┌─────────────────────────────────────────────────────────┐
│                    Frontend (Next.js)                    │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌────────┐│
│  │ Control  │  │   AI     │  │Telemetry │  │Settings││
│  │  Page    │  │  Page    │  │  Page    │  │  Page  ││
│  └──────────┘  └──────────┘  └──────────┘  └────────┘│
└──────────────────────┬──────────────────────────────────┘
                       │ WebSocket + REST API
┌──────────────────────┴──────────────────────────────────┐
│              Backend (Python/FastAPI)                   │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐│
│  │   Server     │  │  Navigation   │  │   Tracking   ││
│  │  (WebSocket) │  │  Controller   │  │   (OpenCV)   ││
│  └──────────────┘  └──────────────┘  └──────────────┘│
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐│
│  │    Camera    │  │    Motors     │  │  Telemetry   ││
│  │  (Picamera2) │  │  (GPIO/L298N) │  │   Monitor    ││
│  └──────────────┘  └──────────────┘  └──────────────┘│
└──────────────────────┬──────────────────────────────────┘
                       │
┌──────────────────────┴──────────────────────────────────┐
│              Hardware (Raspberry Pi 5)                   │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐│
│  │   Camera     │  │ Motor Driver │  │     GPIO     ││
│  │  Module v2   │  │   (L298N)    │  │    Pins      ││
│  └──────────────┘  └──────────────┘  └──────────────┘│
└─────────────────────────────────────────────────────────┘
```

---

## Backend Features

### 1. Camera Module (`modules/camera.py`)

#### Features
- **High-Performance Capture**: Utilizes Picamera2 library for efficient video capture
- **Configurable Resolution**: Supports 640x480 capture resolution at 30 FPS
- **Thread-Safe Frame Access**: Implements locking mechanism for concurrent access
- **Automatic Reconnection**: Self-healing camera connection with error recovery
- **FPS Monitoring**: Real-time frame rate calculation and reporting

#### Technical Details
- **Capture Format**: RGB888
- **Threading Model**: Dedicated capture thread with frame buffering
- **Error Handling**: Graceful degradation with automatic reconnection attempts
- **Performance**: Maintains consistent frame rate with minimal CPU overhead

#### Key Methods
- `start()`: Initializes camera and starts capture thread
- `get_frame()`: Thread-safe frame retrieval
- `get_fps()`: Returns current capture FPS
- `stop()`: Clean shutdown with resource cleanup

---

### 2. Color Tracking Module (`modules/tracking.py`)

#### Features
- **Multi-Color Support**: Tracks 8 different colors (Orange, Red, Blue, Green, Yellow, Purple, Black, Brown)
- **Dynamic Color Switching**: Runtime color change without system restart
- **HSV-Based Detection**: Robust color detection using HSV color space
- **Distance Estimation**: Calculates distance to tracked object using blob area
- **Confidence Scoring**: Provides detection confidence based on blob characteristics
- **Morphological Filtering**: Noise reduction using OpenCV morphological operations

#### Color Configuration
Each color includes:
- HSV min/max ranges for detection
- Display name and emoji for UI
- Calibrated detection parameters

#### Detection Algorithm
1. **Color Space Conversion**: BGR → HSV
2. **Color Thresholding**: In-range filtering
3. **Morphological Operations**: Noise removal (open + close)
4. **Contour Detection**: Find valid blobs
5. **Area Filtering**: Filter by min/max blob area
6. **Centroid Calculation**: Calculate marker center using moments
7. **Distance Estimation**: Inverse square relationship from blob area

#### Key Methods
- `detect(frame)`: Main detection function returning tracking data
- `set_color(color_name)`: Dynamically change tracking color
- `_estimate_distance(blob_area)`: Calculate distance in centimeters
- `_calculate_confidence()`: Compute detection confidence score

---

### 3. Motor Control Module (`modules/motors.py`)

#### Features
- **Differential Drive System**: Independent left/right motor control
- **PWM Speed Control**: Precise speed control using PWM signals
- **Direction Control**: Forward/backward movement via H-bridge
- **Speed Ramping**: Gradual acceleration/deceleration for smooth operation
- **Watchdog Timer**: Automatic motor stop on communication timeout
- **Simulation Mode**: Works without hardware for testing

#### Hardware Interface
- **Motor Driver**: L298N H-bridge
- **GPIO Pins**: BCM pin numbering
  - Left Motor: EN=23, IN1=24, IN2=25
  - Right Motor: EN=17, IN1=27, IN2=22
- **PWM Frequency**: 1000 Hz

#### Safety Features
- **Watchdog Timeout**: 0.5 seconds default timeout
- **Speed Limits**: Configurable max speeds (100% manual, 80% autonomous)
- **Emergency Stop**: Immediate motor halt capability
- **Automatic Cleanup**: GPIO cleanup on shutdown

#### Key Methods
- `set_speed(left, right)`: Set motor speeds with ramping
- `stop()`: Emergency stop all motors
- `get_status()`: Return current motor state
- `_ramp_speeds()`: Gradual speed transitions

---

### 4. Navigation Controller (`modules/navigation.py`)

#### Features
- **State Machine**: Robust state management (IDLE, SEARCHING, LOCKED, FOLLOWING, LOST, STOPPED)
- **PID Controllers**: Dual PID system for centering and distance control
- **Autonomous Following**: Intelligent object following with dynamic speed adjustment
- **Sideways Movement Detection**: Tracks horizontal velocity for predictive steering
- **Zone-Based Control**: FRIDAY-inspired zone-based navigation (left/center/right)
- **Adaptive Speed**: Speed adjustment based on distance and movement patterns

#### State Machine
1. **IDLE**: System ready, waiting for mode change
2. **SEARCHING**: Rotating to find marker
3. **LOCKED**: Marker detected, preparing to follow
4. **FOLLOWING**: Actively tracking and following marker
5. **LOST**: Marker lost, waiting for reacquisition
6. **STOPPED**: Emergency stop state

#### Navigation Algorithm
- **Zone Detection**: Divides frame into left (0-40%), center (40-60%), right (60-100%)
- **Distance-Based Speed**: Closer objects = slower speed, farther = faster
- **Dynamic Steering**: Adjusts turn angle based on horizontal velocity
- **Sudden Movement Detection**: Accelerates response for fast-moving objects

#### PID Tuning
- **Centering PID**: Kp=0.8, Ki=0.0, Kd=0.1
- **Distance PID**: Kp=0.5, Ki=0.0, Kd=0.05
- **Anti-Windup**: Integral term clamping to prevent overshoot

#### Key Methods
- `update(tracking_data)`: Main navigation update function
- `set_mode(mode)`: Switch between manual/auto modes
- `emergency_stop()`: Trigger emergency stop
- `_following_behavior()`: Generate motor commands for following

---

### 5. Telemetry Monitor (`modules/telemetry.py`)

#### Features
- **System Metrics**: CPU usage, temperature, RAM usage
- **Performance Tracking**: Processing and streaming FPS monitoring
- **Network Statistics**: Bytes sent/received tracking
- **Thermal Monitoring**: CPU temperature warnings
- **Uptime Tracking**: System uptime calculation

#### Metrics Collected
- CPU temperature (°C)
- CPU usage (%)
- RAM usage (MB, %)
- Processing FPS
- Streaming FPS
- Network I/O (bytes)
- Uptime (seconds)
- Thermal warnings

#### Key Methods
- `collect_metrics()`: Gather all system metrics
- `get_cpu_temperature()`: Read CPU temp from thermal zone
- `record_processing_frame()`: Track processing FPS
- `record_streaming_frame()`: Track streaming FPS

---

### 6. Communication Server (`modules/server.py`)

#### Features
- **WebSocket Server**: Real-time bidirectional communication using Socket.IO
- **REST API**: HTTP endpoints for configuration and status
- **CORS Support**: Cross-origin resource sharing enabled
- **Client Management**: Tracks connected clients
- **Message Queue**: Async message processing for thread-safe operations
- **Event Handlers**: Comprehensive event handling for all robot commands

#### REST API Endpoints

##### GET `/api/status`
Returns current system status including:
- Navigation mode and state
- Tracking color information
- Connected client count
- Motor status
- Telemetry data

##### GET `/api/config`
Returns all configuration parameters:
- Camera settings (width, height, FPS)
- Tracking parameters (HSV ranges, blob areas)
- Motor limits
- PID controller gains

##### GET `/api/health`
Health check endpoint returning:
- System status
- Uptime
- Timestamp

##### GET `/api/colors`
Returns available tracking colors with:
- Color keys and display names
- HSV ranges
- Current active color

##### POST `/api/config`
Update configuration parameters (requires proper implementation)

##### POST `/api/calibrate/distance`
Calibrate distance estimation using known measurements

#### WebSocket Events

##### Client → Server
- `manual_control`: Send manual movement commands
- `mode_change`: Switch between manual/auto modes
- `auto_command`: Autonomous mode commands
- `emergency_stop`: Trigger emergency stop
- `change_color`: Change tracking color
- `settings_update`: Update system settings

##### Server → Client
- `connected`: Connection confirmation
- `video_frame`: JPEG-encoded video frames (base64)
- `tracking_data`: Marker detection data
- `motor_status`: Current motor speeds and state
- `telemetry`: System telemetry metrics
- `alert`: System alerts and warnings
- `mode_changed`: Mode change notification
- `color_changed`: Color change broadcast

#### Key Methods
- `send_video_frame()`: Broadcast video frames to all clients
- `send_tracking_data()`: Send tracking information
- `send_motor_status()`: Broadcast motor state
- `send_telemetry()`: Send system metrics
- `send_alert()`: Send alert messages

---

### 7. Main Controller (`main.py`)

#### Features
- **Orchestration**: Coordinates all system modules
- **Thread Management**: Manages processing, streaming, and telemetry threads
- **Signal Handling**: Graceful shutdown on SIGINT/SIGTERM
- **Error Recovery**: Comprehensive error handling and logging
- **Queue Management**: Frame queues for processing and streaming pipelines

#### Thread Architecture
1. **Processing Thread**: Camera capture → Tracking → Navigation → Motor control
2. **Streaming Thread**: Frame encoding → WebSocket broadcast
3. **Telemetry Thread**: Metrics collection → WebSocket broadcast

#### Key Methods
- `start()`: Initialize and start all components
- `_processing_loop()`: Main processing pipeline
- `_streaming_loop()`: Video streaming pipeline
- `_telemetry_loop()`: Telemetry update loop
- `stop()`: Graceful shutdown

---

## Frontend Features

### 1. Main Dashboard (`app/page.tsx`)

#### Features
- **Responsive Layout**: Mobile-first design with desktop sidebar
- **Section Navigation**: Tab-based navigation between sections
- **IP Address Management**: Initial IP configuration dialog
- **Connection Status**: Real-time connection indicator
- **Preloader**: Animated loading screen
- **Theme**: Dark theme with orange accent colors

#### Navigation Sections
- **CONTROL**: Robot control interface
- **AI**: Voice assistant and AI features
- **TELEMETRY**: System metrics and monitoring
- **SETTINGS**: Configuration and preferences

---

### 2. Robot Control Page (`app/robot-control/page.tsx`)

#### Features
- **Live Camera Feed**: Real-time video streaming with overlay
- **Mode Selection**: Manual, Autonomous, Patrol modes
- **Color Selection**: Dynamic tracking color switching
- **Control Pad**: Joystick-based movement control
- **Emergency Stop**: Immediate robot halt button
- **Status Display**: Real-time system status information

#### Camera Feed Component (`components/camera-feed.tsx`)
- **Video Display**: Base64 JPEG frame rendering
- **Detection Overlay**: Visual marker detection indicators
- **Grid Overlay**: 3x3 grid for spatial reference
- **Connection Status**: Visual connection indicator
- **FPS Counter**: Real-time frame rate display
- **Tracking Info**: Marker detection status and distance

#### Control Pad Component (`components/control-pad.tsx`)
- **Joystick Control**: Touch/mouse-based directional control
- **Rotation Controls**: Left/right rotation buttons
- **Speed Control**: Adjustable speed (30-100%)
- **Command Repeating**: Configurable repeat interval
- **Visual Feedback**: Real-time command display

#### Features
- **Touch Support**: Full touch event handling
- **Mouse Support**: Desktop mouse control
- **Command Visualization**: Current command display
- **Speed Adjustment**: +/- buttons for speed control
- **Rotation Tracking**: Angle display for rotations

---

### 3. AI Page (`app/ai/page.tsx`)

#### Features
- **Voice Assistant**: Google Gemini Live API integration
- **Voice Input**: Microphone-based command input
- **Text Input**: Alternative text-based commands
- **Command Queue**: Visual queue of pending/executing commands
- **Camera Feed**: Integrated camera view
- **Emergency Stop**: Stop all AI operations

#### Voice Assistant Features (`hooks/useLiveAssistant.ts`)
- **Speech Recognition**: Browser Web Speech API
- **AI Processing**: Gemini Live API for command interpretation
- **Command Execution**: Robot control command execution
- **Audio Playback**: Text-to-speech responses
- **Status Management**: Ready/Listening/Processing states
- **Queue Management**: Command queuing and cancellation

#### Command Types Supported
- Movement commands (forward, backward, left, right, stop)
- Mode changes (manual, autonomous)
- Color changes
- Emergency stop
- Custom commands via AI interpretation

---

### 4. Telemetry Page (`app/telemetry/page.tsx`)

#### Features
- **Real-Time Metrics**: Live system performance data
- **Visual Charts**: CPU and memory history graphs
- **Sensor Display**: Comprehensive sensor readings
- **Status Indicators**: Color-coded status indicators
- **Responsive Grid**: Adaptive layout for different screen sizes

#### Metrics Displayed
- **CPU Usage**: Percentage with warning thresholds
- **RAM Usage**: MB and percentage
- **Connection Status**: Online/offline indicator
- **FPS**: Processing and streaming frame rates
- **Temperature**: CPU temperature with thermal warnings
- **Motor Status**: Left/right motor speeds

---

### 5. Settings Page (`app/settings/page.tsx`)

#### Features
- **IP Configuration**: Backend IP address management
- **Connection Testing**: Test connection to robot
- **Network Information**: Display network details
- **Control Preferences**: Manual control settings
- **Theme Settings**: Dark/light theme toggle (if implemented)

---

### 6. Socket Communication (`lib/robot-socket.tsx`)

#### Features
- **WebSocket Client**: Socket.IO client implementation
- **Auto-Reconnection**: Automatic reconnection on disconnect
- **Event Handling**: Comprehensive event listeners
- **State Management**: React context for global state
- **IP Management**: Dynamic IP address handling

#### Socket Events Handled
- `connect`/`disconnect`: Connection state management
- `video_frame`: Frame reception and display
- `tracking_data`: Tracking information updates
- `motor_status`: Motor state updates
- `telemetry`: System metrics updates
- `alert`: Alert message handling
- `color_changed`: Color change notifications

#### Key Functions
- `sendManualControl()`: Send movement commands
- `changeMode()`: Switch navigation mode
- `sendAutoCommand()`: Autonomous commands
- `emergencyStop()`: Emergency stop
- `changeColor()`: Change tracking color
- `fetchColors()`: Load available colors

---

### 7. IP Address Management (`lib/ip-storage.ts`)

#### Features
- **Local Storage**: Browser-based IP persistence
- **Validation**: IP address format validation
- **Formatting**: IP address normalization
- **URL Generation**: Backend URL construction

#### Functions
- `getStoredIpAddress()`: Retrieve saved IP
- `setStoredIpAddress()`: Save IP address
- `validateIpAddress()`: Validate IP format
- `formatIpAddress()`: Normalize IP format
- `getBackendUrl()`: Construct backend URL

---

### 8. UI Components

#### Component Library
Built on **Shadcn UI** and **Radix UI**:
- **Dialog**: Modal dialogs (IP address dialog)
- **Button**: Styled buttons with variants
- **Card**: Content cards with headers
- **Input**: Form inputs
- **Badge**: Status badges
- **Toast**: Notification toasts

#### Design System
- **Colors**: Dark theme (neutral-900) with orange accents
- **Typography**: Geist font family
- **Spacing**: Consistent spacing scale
- **Responsive**: Mobile-first breakpoints
- **Animations**: Smooth transitions and animations

---

## Communication Protocol

### WebSocket Protocol (Socket.IO)

#### Connection
- **Transport**: WebSocket with polling fallback
- **Reconnection**: Automatic with exponential backoff
- **Timeout**: 30 seconds connection timeout
- **Heartbeat**: Built-in Socket.IO heartbeat

#### Message Format

##### Video Frame
```json
{
  "type": "video_frame",
  "data": "base64_encoded_jpeg",
  "timestamp": 1234567890.123,
  "frame_number": 12345
}
```

##### Tracking Data
```json
{
  "type": "tracking_data",
  "marker_detected": true,
  "position": { "x": 320, "y": 240 },
  "distance_cm": 45.5,
  "confidence": 0.85,
  "blob_area": 5000,
  "timestamp": 1234567890.123
}
```

##### Motor Status
```json
{
  "type": "motor_status",
  "left_speed": 50,
  "right_speed": 50,
  "mode": "manual",
  "state": "idle",
  "timestamp": 1234567890.123
}
```

##### Telemetry
```json
{
  "type": "telemetry",
  "cpu_temp": 45.2,
  "cpu_usage": 25.5,
  "ram_usage_mb": 512.3,
  "ram_total_mb": 2048.0,
  "ram_percent": 25.0,
  "fps_processing": 28.5,
  "fps_streaming": 14.2,
  "uptime_seconds": 3600.0,
  "thermal_warning": false,
  "network_bytes_sent": 1048576,
  "network_bytes_recv": 524288,
  "timestamp": 1234567890.123
}
```

---

## Hardware Integration

### Raspberry Pi 5 Specifications
- **CPU**: 2.4GHz quad-core ARM Cortex-A76
- **RAM**: 4GB/8GB options
- **GPIO**: 40-pin header with BCM numbering
- **Camera**: Raspberry Pi Camera Module v2/v3
- **Power**: 5V USB-C power supply

### Motor Driver (L298N)
- **Voltage**: 5V logic, 12V motor supply
- **Current**: Up to 2A per channel
- **Control**: H-bridge for bidirectional control
- **PWM**: Speed control via enable pins

### GPIO Pin Mapping
```
Left Motor:
  EN  → GPIO 23 (PWM)
  IN1 → GPIO 24 (Direction)
  IN2 → GPIO 25 (Direction)

Right Motor:
  EN  → GPIO 17 (PWM)
  IN1 → GPIO 27 (Direction)
  IN2 → GPIO 22 (Direction)
```

---

## Technical Specifications

### Backend Requirements
- **Python**: 3.9+
- **Libraries**:
  - picamera2 >= 0.3.12
  - opencv-python >= 4.8.0
  - numpy >= 1.24.0
  - fastapi >= 0.104.0
  - uvicorn >= 0.24.0
  - python-socketio >= 5.10.0
  - RPi.GPIO >= 0.7.1
  - psutil >= 5.9.0

### Frontend Requirements
- **Node.js**: 18+
- **Framework**: Next.js 14 (App Router)
- **UI Libraries**:
  - React 18.3.1
  - Shadcn UI / Radix UI
  - Tailwind CSS
  - Socket.IO Client 4.8.1
  - Google Generative AI SDK

### Performance Metrics
- **Camera Capture**: 30 FPS @ 640x480
- **Video Streaming**: 15 FPS @ 480x320
- **Processing Latency**: < 33ms per frame
- **Network Latency**: < 50ms (local network)
- **Motor Response**: < 100ms command execution

### Configuration Parameters

#### Camera
- Resolution: 640x480
- FPS: 30
- Stream Resolution: 480x320
- Stream FPS: 15
- JPEG Quality: 65

#### Tracking
- Min Blob Area: 500 pixels
- Max Blob Area: 50,000 pixels
- Marker Lost Timeout: 3.0 seconds
- Target Distance: 20cm (minimum safe distance)
- Max Tracking Distance: 500cm

#### Motors
- Max Speed: 100% (manual), 80% (autonomous)
- PWM Frequency: 1000 Hz
- Watchdog Timeout: 0.5 seconds
- Acceleration Rate: 5% per update

#### Navigation
- Search Rotation Speed: 30%
- Center Deadzone: 30 pixels
- Distance Deadzone: 10cm

---

## Security Considerations

### Network Security
- **CORS**: Configured for development (allows all origins)
- **No Authentication**: Currently no authentication required
- **Local Network**: Designed for local network use only

### Safety Features
- **Watchdog Timer**: Automatic motor stop on timeout
- **Emergency Stop**: Immediate halt capability
- **Thermal Protection**: CPU temperature monitoring
- **Connection Timeout**: Automatic stop on disconnect

---

## Future Enhancements

### Potential Improvements
1. **Authentication**: User authentication and authorization
2. **SSL/TLS**: Encrypted communication
3. **Multi-Robot Support**: Control multiple robots
4. **Path Planning**: Advanced navigation algorithms
5. **Obstacle Avoidance**: Ultrasonic/LIDAR integration
6. **Mapping**: SLAM (Simultaneous Localization and Mapping)
7. **Machine Learning**: Custom object detection models
8. **Cloud Integration**: Remote access and data logging

---

## Conclusion

VoyagerBot represents a comprehensive robotics platform combining real-time computer vision, autonomous navigation, and modern web technologies. The modular architecture enables easy extension and customization, while the responsive frontend provides an intuitive control interface accessible from any device.

The system demonstrates advanced features including:
- Multi-threaded processing for optimal performance
- Real-time video streaming with low latency
- Intelligent object tracking and following
- AI-powered voice control
- Comprehensive telemetry and monitoring
- Robust error handling and safety features

This documentation provides a complete overview of all implemented features and serves as a reference for developers, users, and stakeholders.

---

**Document Version**: 1.0  
**Last Updated**: 2025  
**Project**: VoyagerBot  
**Platform**: Raspberry Pi 5 + Next.js Web Application



