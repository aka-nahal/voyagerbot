# Troubleshooting Connection Issues

## Connection Not Working on Android

### 1. Verify Network Connectivity

**On your Android phone:**
- Open a browser and try: `http://10.111.22.6:8000/api/health`
- If this doesn't work, the phone can't reach the backend

**Check:**
- Phone and robot are on the same WiFi network
- Backend is running on `10.111.22.6:8000`
- No firewall blocking port 8000

### 2. Check Android Logs

**Via Android Studio:**
- Connect phone via USB
- Enable USB debugging
- In Android Studio: View → Tool Windows → Logcat
- Filter by "robot" or "socket"
- Look for connection errors

**Via ADB:**
```bash
adb logcat | grep -i "socket\|robot\|connection"
```

### 3. Common Issues

**Issue: "Disconnected" but backend is running**
- Check if backend allows connections from your phone's IP
- Verify backend is bound to `0.0.0.0` not `127.0.0.1`
- Check backend logs for connection attempts

**Issue: Network security error**
- Verify `network_security_config.xml` exists
- Check AndroidManifest has `usesCleartextTraffic="true"`
- Try a clean rebuild

**Issue: Socket.IO not connecting**
- Try changing transport order (polling vs websocket)
- Check if backend CORS allows your phone's IP
- Verify backend Socket.IO server is running

### 4. Test Backend Directly

**From phone browser:**
```
http://10.111.22.6:8000/api/health
```

Should return:
```json
{"status": "ok", "uptime": 123.45, "timestamp": 1234567890}
```

### 5. Debug Steps

1. **Clean rebuild:**
   - Build → Clean Project
   - Build → Rebuild Project

2. **Check backend logs:**
   - Look for connection attempts
   - Check for errors

3. **Verify IP address:**
   - Phone's IP should be in same subnet as `10.111.22.6`
   - Try pinging `10.111.22.6` from phone (if possible)

4. **Check backend configuration:**
   - Backend should bind to `0.0.0.0:8000` not `127.0.0.1:8000`
   - Backend should allow CORS from all origins (for testing)

### 6. Connection Debug Info

The app includes debug info (in development):
- Check the debug panel on the right side
- Shows connection status, socket ID, URL

### 7. If Still Not Working

**Try changing the URL temporarily:**
- Edit `frontend/lib/robot-socket.tsx`
- Change `FORCE_SOCKET_URL` to your phone's IP to test local connection
- Or use your computer's IP if backend is on your computer

**Check backend:**
```python
# Backend should start like this:
uvicorn main:app --host 0.0.0.0 --port 8000
```

Not:
```python
uvicorn main:app --host 127.0.0.1 --port 8000  # Wrong!
```






