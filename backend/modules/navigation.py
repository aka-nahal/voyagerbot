"""
State machine and PID controllers for autonomous person following.
Calculates motor commands based on marker position and distance.
"""

import time
import logging
from typing import Dict, Optional, Literal
from enum import Enum

logger = logging.getLogger(__name__)


class State(Enum):
    """Navigation state machine states."""
    IDLE = "idle"
    SEARCHING = "searching"
    LOCKED = "locked"
    FOLLOWING = "following"
    LOST = "lost"
    STOPPED = "stopped"


class PIDController:
    """Proportional-Integral-Derivative controller."""
    
    def __init__(self, kp: float, ki: float, kd: float, max_output: float):
        """
        Initialize PID controller.
        
        Args:
            kp: Proportional gain
            ki: Integral gain
            kd: Derivative gain
            max_output: Maximum output value
        """
        self.kp = kp
        self.ki = ki
        self.kd = kd
        self.max_output = max_output
        
        self.integral = 0.0
        self.prev_error = 0.0
        self.prev_time = time.time()
    
    def update(self, error: float, dt: Optional[float] = None) -> float:
        """
        Update PID controller with new error.
        
        Args:
            error: Current error value
            dt: Time delta in seconds (auto-calculated if None)
            
        Returns:
            PID output value
        """
        current_time = time.time()
        if dt is None:
            dt = current_time - self.prev_time
            if dt <= 0:
                dt = 0.01  # Minimum delta
        
        # Proportional term
        p_term = self.kp * error
        
        # Integral term
        self.integral += error * dt
        # Anti-windup: limit integral
        if self.max_output > 0:
            self.integral = max(-self.max_output, min(self.max_output, self.integral))
        i_term = self.ki * self.integral
        
        # Derivative term
        d_error = (error - self.prev_error) / dt if dt > 0 else 0.0
        d_term = self.kd * d_error
        
        # Calculate output
        output = p_term + i_term + d_term
        
        # Clamp output
        output = max(-self.max_output, min(self.max_output, output))
        
        # Update state
        self.prev_error = error
        self.prev_time = current_time
        
        return output
    
    def reset(self) -> None:
        """Reset PID controller state."""
        self.integral = 0.0
        self.prev_error = 0.0
        self.prev_time = time.time()


class NavigationController:
    """Navigation controller with state machine and PID control."""
    
    def __init__(self, config):
        """
        Initialize navigation controller.
        
        Args:
            config: Configuration module with all parameters
        """
        self.config = config
        self.mode: Literal['manual', 'auto'] = 'manual'
        self.state = State.IDLE
        
        # PID controllers
        self.centering_pid = PIDController(
            config.PID_CENTER_KP,
            config.PID_CENTER_KI,
            config.PID_CENTER_KD,
            config.PID_CENTER_MAX_OUTPUT
        )
        self.distance_pid = PIDController(
            config.PID_DISTANCE_KP,
            config.PID_DISTANCE_KI,
            config.PID_DISTANCE_KD,
            config.PID_DISTANCE_MAX_OUTPUT
        )
        
        # State tracking
        self.marker_detected_count = 0
        self.marker_lost_time: Optional[float] = None
        self.last_tracking_data: Optional[Dict] = None
        self.stable_detection_frames = 0
        self.last_motor_command: Optional[Dict] = None
        
    def set_mode(self, mode: Literal['manual', 'auto']) -> None:
        """
        Set control mode.
        
        Args:
            mode: 'manual' or 'auto'
        """
        if mode != self.mode:
            logger.info(f"Mode changed: {self.mode} -> {mode}")
            self.mode = mode
            
            if mode == 'manual':
                self.set_state(State.IDLE)
                self.reset()
            elif mode == 'auto':
                self.set_state(State.SEARCHING)
    
    def set_state(self, state: State) -> None:
        """
        Set navigation state.
        
        Args:
            state: New state
        """
        if state != self.state:
            logger.info(f"State changed: {self.state.value} -> {state.value}")
            self.state = state
    
    def get_state(self) -> str:
        """
        Get current state as string.
        
        Returns:
            Current state name
        """
        return self.state.value
    
    def emergency_stop(self) -> None:
        """Trigger emergency stop."""
        self.set_state(State.STOPPED)
        self.reset()
        return {
            'left_speed': 0,
            'right_speed': 0,
            'timestamp': time.time()
        }
    
    def reset(self) -> None:
        """Reset navigation state."""
        self.centering_pid.reset()
        self.distance_pid.reset()
        self.marker_detected_count = 0
        self.marker_lost_time = None
        self.last_tracking_data = None
        self.stable_detection_frames = 0
    
    def update(self, tracking_data: Optional[Dict]) -> Dict:
        """
        Update navigation controller with tracking data.
        
        Args:
            tracking_data: Tracking data from ColorTracker
            
        Returns:
            Motor command dictionary
        """
        if self.mode != 'auto':
            return {'left_speed': 0, 'right_speed': 0, 'timestamp': time.time()}
        
        if self.state == State.STOPPED:
            return {'left_speed': 0, 'right_speed': 0, 'timestamp': time.time()}
        
        current_time = time.time()
        
        # Handle state transitions
        if tracking_data and tracking_data.get('detected'):
            # Marker detected
            if self.state == State.SEARCHING:
                self.set_state(State.LOCKED)
                self.marker_detected_count = 1
            elif self.state == State.LOCKED:
                self.marker_detected_count += 1
                if self.marker_detected_count >= 3:
                    self.set_state(State.FOLLOWING)
            elif self.state == State.FOLLOWING:
                self.marker_lost_time = None
            elif self.state == State.LOST:
                self.set_state(State.FOLLOWING)
                self.marker_lost_time = None
        else:
            # Marker not detected
            if self.state == State.FOLLOWING:
                if self.marker_lost_time is None:
                    self.marker_lost_time = current_time
                elif current_time - self.marker_lost_time > self.config.MARKER_LOST_TIMEOUT:
                    self.set_state(State.LOST)
            elif self.state == State.LOCKED:
                self.set_state(State.SEARCHING)
            elif self.state == State.LOST:
                if current_time - self.marker_lost_time > 5.0:
                    self.set_state(State.SEARCHING)
        
        # Generate motor command based on state
        if self.state == State.SEARCHING:
            return self._search_behavior()
        elif self.state == State.LOCKED:
            return {'left_speed': 0, 'right_speed': 0, 'timestamp': current_time}
        elif self.state == State.FOLLOWING:
            return self._following_behavior(tracking_data)
        elif self.state == State.LOST:
            return {'left_speed': 0, 'right_speed': 0, 'timestamp': current_time}
        else:
            return {'left_speed': 0, 'right_speed': 0, 'timestamp': current_time}
    
    def _search_behavior(self) -> Dict:
        """Generate motor command for search behavior."""
        current_time = time.time()
        return {
            'left_speed': self.config.SEARCH_ROTATION_SPEED,
            'right_speed': -self.config.SEARCH_ROTATION_SPEED,
            'timestamp': current_time
        }
    
    def _following_behavior(self, tracking_data: Optional[Dict]) -> Dict:
        """
        Generate motor command for following behavior.
        
        Args:
            tracking_data: Tracking data with marker position and distance
            
        Returns:
            Motor command dictionary
        """
        if not tracking_data or not tracking_data.get('detected'):
            return {'left_speed': 0, 'right_speed': 0, 'timestamp': time.time()}
        
        current_time = time.time()
        dt = 0.033  # Assume ~30 FPS
        
        # Extract tracking data
        centroid = tracking_data.get('centroid')
        distance_cm = tracking_data.get('distance_cm')
        
        if centroid is None or distance_cm is None:
            return {'left_speed': 0, 'right_speed': 0, 'timestamp': current_time}
        
        # Safety check: stop if too close
        if distance_cm < self.config.MIN_SAFE_DISTANCE_CM:
            logger.warning(f"Too close ({distance_cm:.1f}cm) - stopping")
            return {'left_speed': 0, 'right_speed': 0, 'timestamp': current_time}
        
        # Ignore if too far
        if distance_cm > self.config.MAX_TRACKING_DISTANCE_CM:
            return {'left_speed': 0, 'right_speed': 0, 'timestamp': current_time}
        
        # Calculate horizontal error (centering)
        center_x = self.config.CAMERA_WIDTH / 2
        error_x = centroid[0] - center_x
        error_x_normalized = error_x / center_x  # Range: -1 to 1
        
        # Apply deadzone
        if abs(error_x) < self.config.CENTER_DEADZONE:
            error_x_normalized = 0.0
        
        # Calculate distance error
        error_distance = distance_cm - self.config.TARGET_DISTANCE_CM
        
        # Apply deadzone
        if abs(error_distance) < self.config.DISTANCE_DEADZONE:
            error_distance = 0.0
        
        # Run PID controllers
        steering_adjustment = self.centering_pid.update(error_x_normalized, dt)
        speed_adjustment = self.distance_pid.update(error_distance, dt)
        
        # Calculate base speed from distance
        if distance_cm > self.config.TARGET_DISTANCE_CM + 20:
            base_speed = 70
        elif distance_cm > self.config.TARGET_DISTANCE_CM + 5:
            base_speed = 50
        elif distance_cm < self.config.TARGET_DISTANCE_CM - 10:
            base_speed = 20
        else:
            base_speed = 50
        
        # Apply speed adjustment
        base_speed += speed_adjustment
        
        # Apply steering
        left_speed = base_speed + steering_adjustment
        right_speed = base_speed - steering_adjustment
        
        # Clamp to valid range
        max_speed = self.config.AUTO_MAX_SPEED
        left_speed = max(-max_speed, min(max_speed, left_speed))
        right_speed = max(-max_speed, min(max_speed, right_speed))
        
        # Store command
        command = {
            'left_speed': int(left_speed),
            'right_speed': int(right_speed),
            'timestamp': current_time
        }
        
        self.last_motor_command = command
        return command



