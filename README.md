# VoyagerBot 🤖

An advanced autonomous robot control system built on Raspberry Pi 5, featuring real-time video streaming, AI-powered voice control, color-based object tracking, and autonomous navigation.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Python](https://img.shields.io/badge/python-3.9+-green.svg)
![Next.js](https://img.shields.io/badge/next.js-14-black.svg)
![React](https://img.shields.io/badge/react-18-blue.svg)

---

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Quick Start](#quick-start)
- [Documentation](#documentation)
- [Project Structure](#project-structure)
- [Hardware Requirements](#hardware-requirements)
- [Contributing](#contributing)
- [License](#license)

---

## 🎯 Overview

VoyagerBot is a comprehensive robotics platform that combines:
- **Python-based backend** running on Raspberry Pi 5
- **Next.js frontend** accessible via web browsers and mobile devices
- **Real-time computer vision** for object tracking
- **AI voice control** powered by Google Gemini
- **Autonomous navigation** with PID control
- **Mobile app** support via Capacitor

Perfect for robotics enthusiasts, students, and developers interested in autonomous systems, computer vision, and IoT.

---

## ✨ Features

### Backend (Raspberry Pi)
- ✅ **Real-time Video Streaming**: 15 FPS JPEG streaming via WebSocket
- ✅ **Color Tracking**: OpenCV-powered detection with 8 color options (🟠🔴🔵🟢🟡🟣⚫🟤)
- ✅ **Autonomous Navigation**: PID-controlled object following with state machine
- ✅ **Motor Control**: Differential drive with PWM speed control via L298N
- ✅ **Telemetry**: CPU, RAM, temperature, and FPS monitoring
- ✅ **REST API**: Configuration and status endpoints
- ✅ **Safety Features**: Watchdog timer, emergency stop, thermal protection

### Frontend (Web/Mobile)
- ✅ **Responsive UI**: Mobile-first design with dark theme
- ✅ **Live Camera Feed**: Real-time video with detection overlay
- ✅ **Joystick Control**: Touch/mouse-based directional control
- ✅ **AI Voice Assistant**: Natural language commands via Google Gemini
- ✅ **Telemetry Dashboard**: Real-time system metrics visualization
- ✅ **Android App**: Native mobile app via Capacitor
- ✅ **Settings Management**: IP configuration and preferences

---

## 🛠️ Technology Stack

### Backend
| Technology | Purpose |
|------------|---------|
| **Python 3.9+** | Core programming language |
| **FastAPI** | Async web framework |
| **Socket.IO** | WebSocket communication |
| **OpenCV** | Computer vision |
| **Picamera2** | Raspberry Pi camera interface |
| **RPi.GPIO** | GPIO pin control |
| **NumPy** | Numerical computing |

### Frontend
| Technology | Purpose |
|------------|---------|
| **Next.js 14** | React framework with App Router |
| **React 18** | UI library |
| **TypeScript** | Type-safe JavaScript |
| **Tailwind CSS** | Utility-first CSS |
| **Shadcn UI** | Component library |
| **Socket.IO Client** | WebSocket client |
| **Google Gemini AI** | Voice assistant |
| **Capacitor** | Mobile app framework |

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Frontend Layer                        │
│  Next.js Web App + Android Mobile App (Capacitor)      │
│  • Real-time Control  • AI Voice  • Telemetry          │
└─────────────────────┬───────────────────────────────────┘
                      │
              WebSocket + REST API
                      │
┌─────────────────────┴───────────────────────────────────┐
│                   Backend Layer                          │
│  Python on Raspberry Pi 5                               │
│  • Camera  • Tracking  • Navigation  • Motors           │
└─────────────────────┬───────────────────────────────────┘
                      │
┌─────────────────────┴───────────────────────────────────┐
│                  Hardware Layer                          │
│  • Camera Module v2/v3  • L298N Motor Driver            │
│  • DC Motors  • GPIO Pins                               │
└─────────────────────────────────────────────────────────┘
```

**Data Flow**:
```
Camera → Tracking → Navigation → Motors
   ↓
Streaming → WebSocket → Frontend → User
```

---

## 🚀 Quick Start

### Prerequisites
- Raspberry Pi 5 (or 4)
- Raspberry Pi Camera Module
- L298N Motor Driver + DC Motors
- Node.js 18+ (for frontend)
- Python 3.9+ (for backend)

### Backend Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/aka-nahal/voyagerbot.git
   cd voyagerbot/backend
   ```

2. **Install dependencies**
   ```bash
   python3 -m venv venv
   source venv/bin/activate
   pip install -r requirements.txt
   ```

3. **Run the backend**
   ```bash
   python3 main.py
   ```

   Server starts on:
   - REST API: `http://0.0.0.0:8000`
   - WebSocket: `ws://0.0.0.0:8765`

### Frontend Setup

1. **Navigate to frontend**
   ```bash
   cd voyagerbot/frontend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Run development server**
   ```bash
   npm run dev
   ```

   Access at: `http://localhost:3000`

4. **Enter backend IP**
   - On first launch, enter Raspberry Pi IP address
   - Example: `192.168.1.100`

### First Run

1. Start backend on Raspberry Pi
2. Start frontend on your computer or phone
3. Enter backend IP in the frontend
4. Navigate to "Robot Control" page
5. Test manual controls
6. Try autonomous mode by selecting a color

---

## 📚 Documentation

Comprehensive documentation is available in multiple formats:

### 📄 Downloadable Documentation (Complete)

**All documentation in one file - Perfect for printing or offline reading:**

- **[📕 PDF Version](./VoyagerBot_Complete_Documentation.pdf)** (52 pages, 368KB)
  - Complete documentation in PDF format
  - Professional formatting with table of contents
  - Ready for printing or distribution
  
- **[📘 DOCX Version](./VoyagerBot_Complete_Documentation.docx)** (58KB)
  - Editable Microsoft Word format
  - Compatible with Word, Google Docs, LibreOffice
  - Can be customized or branded

- **[📗 Combined Markdown](./COMPLETE_DOCUMENTATION.md)** (Source file)
  - All documentation in one markdown file
  - Project Overview + Backend + Frontend + Features

**Alternative locations:**
- [PDF in docs folder](./docs/VoyagerBot_Complete_Documentation.pdf)
- [DOCX in docs folder](./docs/VoyagerBot_Complete_Documentation.docx)

### 📖 Individual Documentation Files

- **[BACKEND_DOCUMENTATION.md](./BACKEND_DOCUMENTATION.md)** - Complete backend guide
  - Technology stack and dependencies
  - Module documentation (Camera, Motors, Navigation, Tracking, Telemetry, Server)
  - API reference (REST endpoints, WebSocket events)
  - Configuration parameters
  - Hardware integration
  - Installation and setup
  - Development guide

- **[FRONTEND_DOCUMENTATION.md](./FRONTEND_DOCUMENTATION.md)** - Complete frontend guide
  - Technology stack and dependencies
  - Pages and routing
  - Component library
  - State management
  - AI integration (Google Gemini)
  - Mobile app (Capacitor/Android)
  - Styling and theming
  - Development guide

- **[FEATURES_DOCUMENTATION.md](./FEATURES_DOCUMENTATION.md)** - Feature overview
  - System architecture
  - Feature descriptions
  - Communication protocol
  - Technical specifications
  - Performance metrics

### 🔗 Quick Links
- [Backend Installation](./BACKEND_DOCUMENTATION.md#installation--setup)
- [Frontend Installation](./FRONTEND_DOCUMENTATION.md#installation--setup)
- [API Reference](./BACKEND_DOCUMENTATION.md#api-reference)
- [WebSocket Events](./BACKEND_DOCUMENTATION.md#websocket-events)
- [Hardware Setup](./BACKEND_DOCUMENTATION.md#hardware-integration)
- [Configuration](./BACKEND_DOCUMENTATION.md#configuration)

---

## 📁 Project Structure

```
voyagerbot/
├── backend/                    # Python backend
│   ├── main.py                # Main entry point
│   ├── config.py              # Configuration
│   ├── modules/               # Core modules
│   │   ├── camera.py         # Camera capture
│   │   ├── tracking.py       # Color tracking
│   │   ├── navigation.py     # Autonomous navigation
│   │   ├── motors.py         # Motor control
│   │   ├── telemetry.py      # System monitoring
│   │   └── server.py         # WebSocket/REST server
│   └── requirements.txt       # Python dependencies
│
├── frontend/                   # Next.js frontend
│   ├── app/                   # Next.js pages
│   │   ├── page.tsx          # Dashboard
│   │   ├── robot-control/    # Control interface
│   │   ├── ai/               # AI voice assistant
│   │   ├── telemetry/        # System metrics
│   │   └── settings/         # Configuration
│   ├── components/            # React components
│   │   ├── camera-feed.tsx   # Video display
│   │   ├── control-pad.tsx   # Joystick control
│   │   └── ui/               # Shadcn UI components
│   ├── lib/                   # Utilities
│   │   ├── robot-socket.tsx  # Socket.IO client
│   │   └── ip-storage.ts     # IP management
│   ├── hooks/                 # Custom hooks
│   ├── android/               # Android app
│   └── package.json           # Dependencies
│
├── cli_control/                # CLI utilities
├── BACKEND_DOCUMENTATION.md    # Backend docs
├── FRONTEND_DOCUMENTATION.md   # Frontend docs
├── FEATURES_DOCUMENTATION.md   # Features overview
├── README.md                   # This file
└── LICENSE                     # License file
```

---

## 🔧 Hardware Requirements

### Required Components
- **Raspberry Pi 5** (4GB or 8GB RAM) or Raspberry Pi 4
- **Raspberry Pi Camera Module v2 or v3**
- **L298N Motor Driver**
- **2x DC Motors** (6V-12V)
- **Power Supply**: 5V/5A for Pi + 12V for motors
- **Robot Chassis** (optional but recommended)
- **Wheels** to match motors

### GPIO Pin Wiring

```
L298N → Raspberry Pi GPIO (BCM numbering)

Left Motor:
  EN  → GPIO 23
  IN1 → GPIO 24
  IN2 → GPIO 25

Right Motor:
  EN  → GPIO 17
  IN1 → GPIO 27
  IN2 → GPIO 22

Power:
  12V → Motor power supply
  5V  → Logic (from Pi)
  GND → Common ground
```

### Optional Components
- Ultrasonic sensors (for obstacle avoidance)
- IMU sensor (for orientation)
- Battery pack (for mobility)
- LED indicators
- Buzzer (for alerts)

---

## 🤝 Contributing

Contributions are welcome! Here's how you can help:

### How to Contribute

1. **Fork the repository**
2. **Create a feature branch**
   ```bash
   git checkout -b feature/amazing-feature
   ```
3. **Commit your changes**
   ```bash
   git commit -m 'Add amazing feature'
   ```
4. **Push to the branch**
   ```bash
   git push origin feature/amazing-feature
   ```
5. **Open a Pull Request**

### Development Guidelines

- Follow existing code style
- Add comments for complex logic
- Update documentation for new features
- Test thoroughly before submitting
- Keep commits atomic and descriptive

### Areas for Contribution

- **Features**: New sensors, navigation algorithms, UI improvements
- **Documentation**: Tutorials, examples, translations
- **Bug Fixes**: Report and fix issues
- **Testing**: Write tests, improve test coverage
- **Optimization**: Performance improvements

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgments

- **OpenCV** - Computer vision library
- **FastAPI** - Modern web framework
- **Next.js** - React framework
- **Shadcn UI** - Component library
- **Google Gemini** - AI integration
- **Raspberry Pi Foundation** - Hardware platform

---

## 📞 Support & Contact

- **GitHub Issues**: [Report bugs or request features](https://github.com/aka-nahal/voyagerbot/issues)
- **Documentation**: See detailed docs in this repository
- **Discussions**: Use GitHub Discussions for questions

---

## 🎓 Educational Use

VoyagerBot is perfect for:
- **Robotics Education**: Learn autonomous navigation and computer vision
- **IoT Projects**: Understand real-time communication and hardware control
- **AI Integration**: Explore voice-controlled systems
- **Web Development**: Learn Next.js and React with real-world hardware
- **Final Year Projects**: Comprehensive system demonstrating multiple technologies

---

## 🗺️ Roadmap

### Planned Features
- [ ] Obstacle avoidance using ultrasonic sensors
- [ ] Path planning and mapping (SLAM)
- [ ] Multi-robot coordination
- [ ] Custom object detection (ML models)
- [ ] Cloud integration and remote access
- [ ] Gesture control
- [ ] Voice feedback (text-to-speech)
- [ ] Battery monitoring
- [ ] Improved PID tuning interface

---

## 📊 Performance

- **Camera Capture**: 30 FPS @ 640x480
- **Video Streaming**: 15 FPS @ 480x320
- **Processing Latency**: <33ms per frame
- **Network Latency**: <50ms (local network)
- **Motor Response**: <100ms

---

**Built with ❤️ for Semester VII 2025 Final Project**

*VoyagerBot - Explore, Track, Navigate*
