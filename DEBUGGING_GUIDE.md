# Motor Control Debugging Guide

## What Was Fixed

### 1. **Critical Bug: Watchdog Not Starting in Simulation Mode**
   - **Problem**: Watchdog thread only started if GPIO was available
   - **Fix**: Watchdog now always starts, regardless of GPIO availability
   - **Impact**: Motors can now ramp properly even in simulation mode

### 2. **Enhanced Logging Throughout**
   - Frontend: Detailed console logs for every command send attempt
   - Backend: Comprehensive logging at every step of command processing
   - Motor Controller: Logs every speed change and watchdog action

## How to Debug

### Frontend Console (Browser DevTools)
Look for these messages when pressing controls:

1. **Command Send Attempt**:
   ```
   🔵 sendManualControl called: {command: 'forward', speed: 75, socket: true, connected: true}
   🚀 EMITTING manual_control event: {command: 'forward', speed: 75}
   ```

2. **Connection Status**:
   ```
   ✅ Frontend: Connected to robot backend
   Socket ID: abc123
   ```

3. **Motor Status Received**:
   ```
   📊 Frontend: Received motor_status: {left_speed: 75, right_speed: 75, ...}
   ```

### Backend Logs
Look for these messages when commands are received:

1. **Event Received**:
   ```
   🔵 EVENT RECEIVED: manual_control from <socket_id>
   📡 Manual control received: command='forward' @ 75%
   ```

2. **Motor Controller Call**:
   ```
   → Calling motor_controller.set_speed(75, 75)
   ⚙️ set_speed called: L=75, R=75
   ```

3. **Status Sent**:
   ```
   📊 Motor status: L=75, R=75, target L=75, target R=75
   ✓ Motor status sent via socket
   ```

### Common Issues & Solutions

#### Issue: "Socket not ready" in frontend
- **Check**: Is `connected` state true?
- **Check**: Is socket ID present?
- **Solution**: Verify backend is running and URL is correct

#### Issue: No backend logs when pressing buttons
- **Check**: Is the socket connection established? (Look for "Client connected" in backend)
- **Check**: Is the event handler registered? (Look for "Socket.IO event handlers registered")
- **Solution**: Restart backend and check initialization logs

#### Issue: Commands received but motors don't move
- **Check**: Look for "set_speed called" in logs
- **Check**: Watchdog loop is running (should see "Watchdog loop started")
- **Check**: GPIO availability (look for "GPIO initialized" or "simulation mode")
- **Solution**: If GPIO not available, motors run in simulation mode (check logs for "Simulation: L=X, R=Y")

#### Issue: Watchdog timeout
- **Check**: Commands being sent frequently enough? (Should be every 300ms)
- **Check**: Last command time vs watchdog timeout (0.5s)
- **Solution**: Ensure frontend is sending repeated commands while button is held

## Testing Checklist

- [ ] Backend starts without errors
- [ ] Frontend connects (see "Client connected" in backend logs)
- [ ] Press forward button → See logs on both frontend and backend
- [ ] Motor status updates in frontend UI
- [ ] Commands repeat while button is held (check console logs)
- [ ] Motors stop when button released
- [ ] Watchdog stops motors after 0.5s of no commands

## Connection Flow

```
Frontend Button Press
  ↓
handleMovement() / handleRotation()
  ↓
startRepeatingCommand()
  ↓
sendManualControl() (every 300ms)
  ↓
socket.emit('manual_control', {command, speed})
  ↓
Backend: handle_manual_control()
  ↓
motor_controller.set_speed()
  ↓
Watchdog loop ramps speeds
  ↓
motor_status event sent back
  ↓
Frontend receives motor_status
```

## GPIO Status Check

In backend logs, look for:
- `GPIO initialized successfully` → Hardware mode
- `Running in simulation mode` → Software simulation mode

If GPIO is not available:
- Motors will still receive commands
- Speed changes will be logged
- Watchdog will still work
- But no actual GPIO pins will be controlled

