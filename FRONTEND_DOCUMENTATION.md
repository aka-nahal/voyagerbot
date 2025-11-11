# VoyagerBot Frontend Documentation

## Table of Contents
1. [Overview](#overview)
2. [Technology Stack](#technology-stack)
3. [Architecture](#architecture)
4. [Installation & Setup](#installation--setup)
5. [Project Structure](#project-structure)
6. [Pages & Routing](#pages--routing)
7. [Components](#components)
8. [State Management](#state-management)
9. [AI Integration](#ai-integration)
10. [Mobile App](#mobile-app)
11. [Styling & Theme](#styling--theme)
12. [Development Guide](#development-guide)

---

## Overview

VoyagerBot frontend is a modern, responsive web application built with Next.js 14, providing an intuitive interface for controlling and monitoring the robot. It features real-time video streaming, voice-controlled AI commands, comprehensive telemetry visualization, and can be deployed as both a web app and Android mobile app.

### Key Features
- **Real-time Control**: WebSocket-based robot control with minimal latency
- **Live Video Streaming**: JPEG video stream with tracking overlay
- **AI Voice Assistant**: Google Gemini-powered voice commands
- **Mobile Support**: Responsive design + native Android app (Capacitor)
- **Telemetry Dashboard**: Real-time system metrics visualization
- **Dark Theme**: Modern dark UI with orange accent colors
- **Offline-Ready**: Works without backend for UI development

---

## Technology Stack

### Core Framework

| Technology | Version | Purpose |
|------------|---------|---------|
| **Next.js** | 14.2.25 | React framework with App Router |
| **React** | 18.3.1 | UI library |
| **TypeScript** | 5.x | Type-safe JavaScript |
| **Node.js** | 18+ | Runtime environment |

### UI & Styling

| Library | Version | Purpose |
|---------|---------|---------|
| **Tailwind CSS** | 3.4.17 | Utility-first CSS framework |
| **Shadcn UI** | Latest | Component library |
| **Radix UI** | Various | Headless UI primitives |
| **Lucide React** | 0.454.0 | Icon library |
| **Geist Font** | 1.3.1 | Typography |
| **class-variance-authority** | 0.7.1 | Component variants |
| **clsx** | 2.1.1 | Conditional className utility |
| **tailwind-merge** | 2.5.5 | Tailwind class merging |

### Real-time Communication

| Library | Version | Purpose |
|---------|---------|---------|
| **Socket.IO Client** | 4.8.1 | WebSocket communication |

### AI Integration

| Library | Version | Purpose |
|---------|---------|---------|
| **@google/generative-ai** | 0.24.1 | Google Gemini AI SDK |
| **@google/genai** | 1.29.0 | Additional Gemini features |

### Mobile App

| Library | Version | Purpose |
|---------|---------|---------|
| **@capacitor/core** | 7.4.4 | Native app runtime |
| **@capacitor/android** | 7.4.4 | Android platform support |
| **@capacitor/cli** | 7.4.4 | Build tools |

### Forms & Validation

| Library | Version | Purpose |
|---------|---------|---------|
| **react-hook-form** | 7.54.1 | Form management |
| **zod** | 3.24.1 | Schema validation |
| **@hookform/resolvers** | 3.9.1 | Form validators |

### Charts & Visualization

| Library | Version | Purpose |
|---------|---------|---------|
| **recharts** | 2.15.0 | Data visualization |

### UI Components (Radix UI)

Full list of Radix UI components:
- Accordion, Alert Dialog, Aspect Ratio, Avatar
- Checkbox, Collapsible, Context Menu, Dialog
- Dropdown Menu, Hover Card, Label, Menubar
- Navigation Menu, Popover, Progress, Radio Group
- Scroll Area, Select, Separator, Slider
- Slot, Switch, Tabs, Toast, Toggle
- Toggle Group, Tooltip

### Additional Libraries

| Library | Purpose |
|---------|---------|
| **next-themes** | Theme switching |
| **sonner** | Toast notifications |
| **cmdk** | Command palette |
| **date-fns** | Date utilities |
| **embla-carousel-react** | Carousel component |
| **react-day-picker** | Date picker |
| **react-resizable-panels** | Resizable layouts |
| **vaul** | Drawer component |
| **input-otp** | OTP input |

### Development Tools

| Tool | Version | Purpose |
|------|---------|---------|
| **TypeScript** | 5.x | Static typing |
| **PostCSS** | 8.5 | CSS processing |
| **Autoprefixer** | 10.4.20 | CSS vendor prefixes |

### Complete Dependencies

See `frontend/package.json` for the full dependency list.

---

## Architecture

### Application Architecture

```
┌─────────────────────────────────────────────────────────┐
│                  Next.js App Router                      │
│                   (app directory)                        │
└─────────────────────────────────────────────────────────┘
                            │
         ┌──────────────────┼──────────────────┐
         │                  │                  │
         ▼                  ▼                  ▼
┌─────────────────┐ ┌─────────────┐ ┌─────────────────┐
│     Pages       │ │ Components  │ │      Lib        │
│                 │ │             │ │                 │
│ • Control       │ │ • Camera    │ │ • Socket        │
│ • AI            │ │ • Control   │ │ • IP Storage    │
│ • Telemetry     │ │ • UI (Radix)│ │ • Hooks         │
│ • Settings      │ │ • Charts    │ │ • Utils         │
└─────────────────┘ └─────────────┘ └─────────────────┘
         │                  │                  │
         └──────────────────┼──────────────────┘
                            │
┌─────────────────────────────────────────────────────────┐
│              State Management Layer                      │
│  ┌────────────────────────────────────────────────────┐ │
│  │  RobotSocketProvider (React Context)               │ │
│  │  • Socket connection state                         │ │
│  │  • Video frames                                    │ │
│  │  • Tracking data                                   │ │
│  │  • Motor status                                    │ │
│  │  • Telemetry metrics                               │ │
│  └────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
                            │
         ┌──────────────────┼──────────────────┐
         │                  │                  │
         ▼                  ▼                  ▼
┌─────────────────┐ ┌─────────────┐ ┌─────────────────┐
│   WebSocket     │ │  REST API   │ │   Google AI     │
│  (Socket.IO)    │ │   (Fetch)   │ │     (Gemini)    │
│                 │ │             │ │                 │
│ ws://pi:8765    │ │http://pi:8000│ │  Cloud API      │
└─────────────────┘ └─────────────┘ └─────────────────┘
```

### Data Flow

```
Backend WebSocket ──→ Socket.IO Client ──→ React Context ──→ Components
                                                │
User Input ──→ Components ──→ Socket.IO Client ──→ Backend

AI Voice ──→ Google Gemini ──→ Command Parser ──→ Socket.IO ──→ Backend
```

### Page Routing (Next.js App Router)

```
app/
├── page.tsx                    # Dashboard (/)
├── robot-control/
│   └── page.tsx               # Robot Control (/robot-control)
├── ai/
│   └── page.tsx               # AI Assistant (/ai)
├── telemetry/
│   └── page.tsx               # Telemetry (/telemetry)
├── settings/
│   └── page.tsx               # Settings (/settings)
├── command-center/
│   └── page.tsx               # Command Center (/command-center)
├── operations/
│   └── page.tsx               # Operations (/operations)
├── systems/
│   └── page.tsx               # Systems (/systems)
├── intelligence/
│   └── page.tsx               # Intelligence (/intelligence)
└── agent-network/
    └── page.tsx               # Agent Network (/agent-network)
```

---

## Installation & Setup

### Prerequisites

- **Node.js**: 18.x or higher
- **npm**, **yarn**, or **pnpm**: Package manager
- **Backend**: VoyagerBot backend running (for full functionality)

### Installation Steps

1. **Clone Repository**
   ```bash
   git clone https://github.com/aka-nahal/voyagerbot.git
   cd voyagerbot/frontend
   ```

2. **Install Dependencies**
   ```bash
   npm install
   # or
   yarn install
   # or
   pnpm install
   ```

3. **Configure Environment (Optional)**
   Create `.env.local` for custom configuration:
   ```bash
   NEXT_PUBLIC_API_URL=http://192.168.1.100:8000
   NEXT_PUBLIC_WS_URL=ws://192.168.1.100:8765
   ```

4. **Run Development Server**
   ```bash
   npm run dev
   # or
   yarn dev
   # or
   pnpm dev
   ```

   Server starts at: `http://localhost:3000`

5. **Build for Production**
   ```bash
   npm run build
   npm start
   ```

6. **Access the Application**
   - Open browser: `http://localhost:3000`
   - On first launch, enter backend IP address
   - IP is saved in localStorage for future sessions

### Network Configuration

The frontend is configured to bind to all network interfaces:

```json
"scripts": {
  "dev": "next dev -H 0.0.0.0 -p 3000",
  "start": "next start -H 0.0.0.0 -p 3000"
}
```

This allows access from:
- Local: `http://localhost:3000`
- LAN: `http://<your-ip>:3000`
- Mobile devices on same network

---

## Project Structure

```
frontend/
├── app/                          # Next.js App Router pages
│   ├── page.tsx                 # Main dashboard
│   ├── layout.tsx               # Root layout
│   ├── robot-control/           # Robot control page
│   ├── ai/                      # AI assistant page
│   ├── telemetry/               # Telemetry page
│   ├── settings/                # Settings page
│   └── ...                      # Other pages
│
├── components/                   # React components
│   ├── camera-feed.tsx          # Video stream component
│   ├── control-pad.tsx          # Joystick control
│   ├── ui/                      # Shadcn UI components
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── dialog.tsx
│   │   └── ...
│   └── ...
│
├── lib/                         # Utilities and libraries
│   ├── robot-socket.tsx         # Socket.IO client & context
│   ├── ip-storage.ts            # IP address management
│   ├── utils.ts                 # Utility functions
│   └── ...
│
├── hooks/                       # Custom React hooks
│   ├── useLiveAssistant.ts     # AI voice assistant hook
│   └── ...
│
├── styles/                      # Global styles
│   └── globals.css             # Tailwind imports & customs
│
├── public/                      # Static assets
│   ├── favicon.ico
│   └── ...
│
├── android/                     # Capacitor Android project
│   ├── app/
│   └── build.gradle
│
├── capacitor.config.ts          # Capacitor configuration
├── next.config.mjs              # Next.js configuration
├── tailwind.config.ts           # Tailwind CSS config
├── tsconfig.json                # TypeScript config
├── package.json                 # Dependencies & scripts
└── components.json              # Shadcn UI config
```

---

## Pages & Routing

### Main Dashboard (`app/page.tsx`)

**Route**: `/`

**Purpose**: Central hub with navigation to all sections.

**Features**:
- Section navigation tabs
- IP address configuration dialog
- Connection status indicator
- Responsive layout (mobile/desktop)
- Animated preloader

**Sections**:
- CONTROL: Robot control interface
- AI: Voice assistant
- TELEMETRY: System monitoring
- SETTINGS: Configuration

**Key Components**:
```tsx
- IPAddressDialog: Initial IP setup
- Navigation tabs
- Sidebar (desktop)
- Mobile menu
```

---

### Robot Control Page (`app/robot-control/page.tsx`)

**Route**: `/robot-control`

**Purpose**: Main robot control interface.

**Features**:
- Live camera feed with overlay
- Manual control pad (joystick)
- Mode switching (Manual/Auto/Patrol)
- Color selection for tracking
- Emergency stop button
- Status display

**Components Used**:
```tsx
- CameraFeed: Video stream display
- ControlPad: Joystick controller
- Card: UI containers
- Button: Control buttons
- Badge: Status indicators
```

**State**:
```typescript
const {
  isConnected,
  videoFrame,
  trackingData,
  motorStatus,
  sendManualControl,
  changeMode,
  emergencyStop,
  changeColor
} = useRobotSocket();
```

---

### AI Page (`app/ai/page.tsx`)

**Route**: `/ai`

**Purpose**: AI-powered voice control interface.

**Features**:
- Voice assistant (Google Gemini)
- Voice input via microphone
- Text input alternative
- Command queue visualization
- Integrated camera feed
- Emergency stop

**AI Capabilities**:
- Natural language understanding
- Robot control commands
- Context-aware responses
- Voice synthesis

**Hook Used**:
```typescript
const {
  status,
  isListening,
  transcript,
  response,
  commandQueue,
  startListening,
  stopListening,
  sendTextMessage,
  cancelCommand
} = useLiveAssistant(ipAddress);
```

---

### Telemetry Page (`app/telemetry/page.tsx`)

**Route**: `/telemetry`

**Purpose**: System monitoring and metrics visualization.

**Features**:
- Real-time metrics display
- CPU/RAM usage charts
- Temperature monitoring
- FPS counters
- Connection status
- Motor status
- Color-coded warnings

**Metrics Displayed**:
- CPU usage (%)
- CPU temperature (°C)
- RAM usage (MB, %)
- Processing FPS
- Streaming FPS
- Motor speeds
- Connection status

**Components**:
```tsx
- Card: Metric containers
- Progress: CPU/RAM bars
- Badge: Status indicators
- Charts: Usage graphs (if implemented)
```

---

### Settings Page (`app/settings/page.tsx`)

**Route**: `/settings`

**Purpose**: Application configuration.

**Features**:
- Backend IP address management
- Connection testing
- Network information
- Control preferences
- System settings

**Functions**:
```typescript
- Change backend IP
- Test connection
- View network details
- Clear saved settings
```

---

## Components

### CameraFeed (`components/camera-feed.tsx`)

**Purpose**: Display live video stream with tracking overlay.

**Props**:
```typescript
interface CameraFeedProps {
  videoFrame?: string;          // Base64 JPEG
  trackingData?: TrackingData;
  isConnected: boolean;
  className?: string;
}
```

**Features**:
- Base64 JPEG rendering
- Detection marker overlay
- 3x3 grid overlay
- FPS counter
- Connection indicator
- Tracking info display
- Distance indicator

**Tracking Overlay**:
- Green circle: Marker detected
- Crosshair: Marker center
- Distance text
- Confidence indicator

---

### ControlPad (`components/control-pad.tsx`)

**Purpose**: Joystick-based robot control.

**Props**:
```typescript
interface ControlPadProps {
  onCommand: (direction: Direction, speed: number) => void;
  disabled?: boolean;
}
```

**Features**:
- Touch/mouse joystick
- 8-directional control
- Speed adjustment (30-100%)
- Rotation buttons
- Command repeat
- Visual feedback

**Controls**:
- Joystick: Forward, backward, left, right, diagonals
- Left/Right buttons: Rotation
- +/- buttons: Speed adjustment
- Current command display

**Usage**:
```tsx
<ControlPad
  onCommand={(direction, speed) => {
    sendManualControl(direction, speed);
  }}
  disabled={!isConnected}
/>
```

---

### Shadcn UI Components (`components/ui/`)

Pre-built, customizable components from Shadcn UI:

**Layout**:
- `Card`: Container with header/footer
- `Separator`: Divider line
- `ScrollArea`: Scrollable container
- `Tabs`: Tab navigation

**Inputs**:
- `Button`: Action button
- `Input`: Text input
- `Select`: Dropdown select
- `Checkbox`: Checkbox input
- `Switch`: Toggle switch
- `Slider`: Range slider
- `RadioGroup`: Radio buttons

**Feedback**:
- `Toast`: Notification popup
- `Dialog`: Modal dialog
- `AlertDialog`: Confirmation dialog
- `Progress`: Progress bar
- `Badge`: Status badge
- `Tooltip`: Hover tooltip

**Navigation**:
- `NavigationMenu`: Nav menu
- `Menubar`: Menu bar
- `DropdownMenu`: Dropdown
- `ContextMenu`: Right-click menu

**Overlays**:
- `Popover`: Popup content
- `HoverCard`: Hover card
- `Sheet`: Side panel

---

## State Management

### RobotSocketProvider (`lib/robot-socket.tsx`)

**Purpose**: Centralized Socket.IO connection and state management.

**Context Provider**:
```tsx
<RobotSocketProvider>
  {/* App components */}
</RobotSocketProvider>
```

**Hook**:
```typescript
const {
  // Connection state
  isConnected,
  ipAddress,
  setIpAddress,
  
  // Data streams
  videoFrame,          // Base64 JPEG
  trackingData,        // Marker detection
  motorStatus,         // Motor state
  telemetry,           // System metrics
  alerts,              // System alerts
  
  // Control functions
  sendManualControl,   // Send movement commands
  changeMode,          // Switch manual/auto
  sendAutoCommand,     // Auto mode commands
  emergencyStop,       // Emergency stop
  changeColor,         // Change tracking color
  
  // Configuration
  fetchColors,         // Get available colors
  availableColors      // Color list
} = useRobotSocket();
```

**State Structure**:
```typescript
interface RobotSocketState {
  isConnected: boolean;
  ipAddress: string;
  videoFrame: string | null;
  trackingData: TrackingData | null;
  motorStatus: MotorStatus | null;
  telemetry: Telemetry | null;
  alerts: Alert[];
  availableColors: Color[];
}
```

**WebSocket Events Handled**:
- `connect` / `disconnect`: Connection state
- `video_frame`: Frame updates
- `tracking_data`: Tracking updates
- `motor_status`: Motor updates
- `telemetry`: Metrics updates
- `alert`: Alert messages
- `color_changed`: Color updates

---

### IP Address Storage (`lib/ip-storage.ts`)

**Purpose**: Persist backend IP address in localStorage.

**Functions**:
```typescript
// Get stored IP
const ip = getStoredIpAddress(): string | null

// Save IP
setStoredIpAddress(ip: string): void

// Validate IP format
const isValid = validateIpAddress(ip: string): boolean

// Format IP (remove whitespace, etc.)
const formatted = formatIpAddress(ip: string): string

// Get full backend URL
const url = getBackendUrl(ip: string): string
```

**Usage**:
```typescript
import { getStoredIpAddress, setStoredIpAddress } from '@/lib/ip-storage';

// On app load
const savedIp = getStoredIpAddress();

// On IP change
setStoredIpAddress('192.168.1.100');
```

---

## AI Integration

### Google Gemini Live API

**Purpose**: Natural language voice control for robot.

**Hook**: `useLiveAssistant` (`hooks/useLiveAssistant.ts`)

**Setup**:
```typescript
const {
  status,           // 'ready' | 'listening' | 'processing'
  isListening,
  transcript,       // Current speech transcription
  response,         // AI response text
  commandQueue,     // Pending commands
  startListening,
  stopListening,
  sendTextMessage,
  cancelCommand
} = useLiveAssistant(ipAddress);
```

**Features**:
- Speech-to-text (Web Speech API)
- Google Gemini Live API integration
- Command parsing and execution
- Text-to-speech responses
- Command queue management
- Context awareness

**Command Examples**:
```
User: "Move forward"
AI: Executes forward movement

User: "Follow the blue marker"
AI: Changes color to blue, enables auto mode

User: "Stop"
AI: Emergency stop

User: "What's the CPU temperature?"
AI: Queries telemetry, responds with temperature
```

**Configuration**:
```typescript
// Gemini API Key (set in environment)
NEXT_PUBLIC_GEMINI_API_KEY=your_api_key_here
```

**System Prompt**:
The AI is configured with robot control context:
- Available commands
- Current status
- Safety protocols
- Response formatting

---

## Mobile App

### Capacitor Android App

**Purpose**: Native Android app version of the frontend.

**Build Configuration**: `capacitor.config.ts`

```typescript
const config: CapacitorConfig = {
  appId: 'com.voyagerbot.app',
  appName: 'VoyagerBot',
  webDir: 'out',
  server: {
    androidScheme: 'https'
  }
};
```

### Building Android App

1. **Build Next.js**
   ```bash
   npm run build:android
   # or manually:
   npm run build
   npx cap sync android
   ```

2. **Open in Android Studio**
   ```bash
   npm run android:open
   # or manually:
   npx cap open android
   ```

3. **Build APK**
   - In Android Studio: Build → Build Bundle(s) / APK(s) → Build APK(s)
   - Or use PowerShell scripts:
     ```powershell
     .\build-apk.ps1
     .\rebuild-apk.ps1
     ```

### Android Features

- Native app performance
- Offline capabilities
- System integration
- Full-screen mode
- Camera access (if needed)

### Android Requirements

- Android Studio
- Java JDK 11+
- Android SDK
- Gradle

---

## Styling & Theme

### Tailwind CSS Configuration

**File**: `tailwind.config.ts`

**Key Settings**:
```typescript
{
  darkMode: ['class'],
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}'
  ],
  theme: {
    extend: {
      colors: { /* HSL color variables */ },
      borderRadius: { /* Custom radii */ },
      keyframes: { /* Animations */ }
    }
  }
}
```

### Color System

Uses CSS custom properties (HSL):

```css
:root {
  --background: 0 0% 100%;
  --foreground: 0 0% 3.9%;
  --primary: 25 95% 53%;      /* Orange */
  --secondary: 0 0% 96.1%;
  /* ... */
}

.dark {
  --background: 0 0% 3.9%;    /* Dark gray */
  --foreground: 0 0% 98%;
  --primary: 25 95% 53%;      /* Orange accent */
  /* ... */
}
```

**Primary Colors**:
- Background: Neutral 900 (dark)
- Foreground: Neutral 50 (light)
- Primary: Orange (robot theme)
- Secondary: Neutral 800

### Typography

**Font**: Geist (sans-serif)

```typescript
import { GeistSans } from 'geist/font/sans';

<html className={GeistSans.className}>
```

### Global Styles

**File**: `styles/globals.css`

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

/* Custom CSS variables */
@layer base {
  :root {
    /* Color variables */
  }
}
```

### Component Styling

Uses utility-first Tailwind classes:

```tsx
<div className="flex flex-col gap-4 p-6 bg-neutral-900 rounded-lg">
  <h1 className="text-2xl font-bold text-orange-500">Title</h1>
  <p className="text-neutral-300">Description</p>
</div>
```

### Responsive Design

Tailwind breakpoints:
- `sm`: 640px
- `md`: 768px
- `lg`: 1024px
- `xl`: 1280px
- `2xl`: 1536px

**Example**:
```tsx
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
  {/* Responsive grid */}
</div>
```

---

## Development Guide

### Adding New Pages

1. **Create page file**:
   ```bash
   mkdir app/my-page
   touch app/my-page/page.tsx
   ```

2. **Implement page**:
   ```tsx
   'use client';
   
   export default function MyPage() {
     return (
       <div className="container mx-auto p-6">
         <h1 className="text-3xl font-bold">My Page</h1>
       </div>
     );
   }
   ```

3. **Add to navigation**:
   Update `app/page.tsx` navigation.

### Adding New Components

1. **Create component**:
   ```bash
   touch components/my-component.tsx
   ```

2. **Implement component**:
   ```tsx
   interface MyComponentProps {
     title: string;
   }
   
   export function MyComponent({ title }: MyComponentProps) {
     return <div>{title}</div>;
   }
   ```

3. **Use component**:
   ```tsx
   import { MyComponent } from '@/components/my-component';
   
   <MyComponent title="Hello" />
   ```

### Adding Shadcn UI Components

```bash
npx shadcn-ui@latest add button
npx shadcn-ui@latest add card
npx shadcn-ui@latest add dialog
```

### Custom Hooks

Create in `hooks/` directory:

```typescript
// hooks/useMyHook.ts
export function useMyHook() {
  const [state, setState] = useState();
  
  return { state, setState };
}
```

### Connecting to Backend

Use `useRobotSocket` hook:

```tsx
'use client';

import { useRobotSocket } from '@/lib/robot-socket';

export default function MyPage() {
  const { isConnected, videoFrame, sendManualControl } = useRobotSocket();
  
  return (
    <div>
      {isConnected ? 'Connected' : 'Disconnected'}
    </div>
  );
}
```

### Environment Variables

Create `.env.local`:

```bash
NEXT_PUBLIC_GEMINI_API_KEY=your_key_here
NEXT_PUBLIC_DEFAULT_BACKEND_IP=192.168.1.100
```

Access in code:
```typescript
const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
```

### Testing

**Development server**:
```bash
npm run dev
```

**Production build**:
```bash
npm run build
npm start
```

**Linting**:
```bash
npm run lint
```

### Debugging

**React DevTools**: Install browser extension

**Console Logging**:
```typescript
console.log('Debug:', { isConnected, videoFrame });
```

**Network Tab**: Monitor WebSocket/HTTP requests

**Next.js DevTools**: Built-in developer overlay

### Performance Optimization

**Image Optimization**:
```tsx
import Image from 'next/image';

<Image src="/image.jpg" width={500} height={500} alt="Image" />
```

**Code Splitting**:
```tsx
import dynamic from 'next/dynamic';

const HeavyComponent = dynamic(() => import('./HeavyComponent'), {
  loading: () => <p>Loading...</p>
});
```

**Memoization**:
```tsx
import { memo, useMemo, useCallback } from 'react';

const MemoizedComponent = memo(MyComponent);

const memoizedValue = useMemo(() => computeValue(), [deps]);
const memoizedCallback = useCallback(() => {}, [deps]);
```

### Common Issues

**Module not found**:
```bash
npm install
# or
rm -rf node_modules package-lock.json
npm install
```

**Type errors**:
```bash
npm run build
# Check TypeScript errors
```

**Port in use**:
```bash
# Change port
npm run dev -- -p 3001
```

**WebSocket connection failed**:
- Check backend IP address
- Verify backend is running
- Check firewall settings
- Ensure same network

---

## Deployment

### Web Deployment

**Vercel** (recommended):
```bash
npm install -g vercel
vercel
```

**Other platforms**:
- Netlify
- AWS Amplify
- Docker

**Build**:
```bash
npm run build
npm start
```

### Android Deployment

**Debug APK**:
```bash
npm run build:android
# Open Android Studio
# Build → Build APK
```

**Release APK**:
1. Configure signing in Android Studio
2. Build → Generate Signed Bundle/APK
3. Follow wizard

---

## API Reference

### useRobotSocket Hook

```typescript
const {
  // Connection
  isConnected: boolean,
  ipAddress: string,
  setIpAddress: (ip: string) => void,
  
  // Data
  videoFrame: string | null,
  trackingData: TrackingData | null,
  motorStatus: MotorStatus | null,
  telemetry: Telemetry | null,
  alerts: Alert[],
  availableColors: Color[],
  
  // Actions
  sendManualControl: (direction: Direction, speed: number) => void,
  changeMode: (mode: 'manual' | 'auto') => void,
  sendAutoCommand: (command: string) => void,
  emergencyStop: () => void,
  changeColor: (color: string) => void,
  fetchColors: () => Promise<void>
} = useRobotSocket();
```

### useLiveAssistant Hook

```typescript
const {
  status: 'ready' | 'listening' | 'processing',
  isListening: boolean,
  transcript: string,
  response: string,
  commandQueue: Command[],
  startListening: () => void,
  stopListening: () => void,
  sendTextMessage: (text: string) => void,
  cancelCommand: (id: string) => void
} = useLiveAssistant(ipAddress: string);
```

---

## License

This project is licensed under the terms specified in the LICENSE file.

---

## Support

For issues and questions:
- GitHub Issues: https://github.com/aka-nahal/voyagerbot/issues
- Documentation: See BACKEND_DOCUMENTATION.md and FEATURES_DOCUMENTATION.md

---

**Last Updated**: November 2025  
**Version**: 1.0  
**Framework**: Next.js 14 + React 18 + TypeScript
