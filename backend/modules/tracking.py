"""
Orange marker detection using OpenCV color tracking.
Fast, lightweight, reliable detection.
"""

import cv2
import numpy as np
import logging
from typing import Dict, Optional, Tuple
import math

logger = logging.getLogger(__name__)


class ColorTracker:
    """Color-based marker tracker with distance estimation."""
    
    def __init__(
        self,
        hsv_min: list[int],
        hsv_max: list[int],
        min_area: int,
        max_area: int,
        distance_calibration_factor: float,
        known_marker_width_cm: float
    ):
        """
        Initialize color tracker.
        
        Args:
            hsv_min: Minimum HSV values [H, S, V]
            hsv_max: Maximum HSV values [H, S, V]
            min_area: Minimum blob area in pixels
            max_area: Maximum blob area in pixels
            distance_calibration_factor: Calibration factor for distance estimation
            known_marker_width_cm: Known marker width in cm for calibration
        """
        self.hsv_min = np.array(hsv_min)
        self.hsv_max = np.array(hsv_max)
        self.min_area = min_area
        self.max_area = max_area
        self.distance_calibration_factor = distance_calibration_factor
        self.known_marker_width_cm = known_marker_width_cm
        
        # Morphological kernel for noise removal
        self.kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
        
        # Previous detection for stability check
        self.prev_centroid: Optional[Tuple[int, int]] = None
        self.stable_detections = 0
        
    def detect(self, frame: np.ndarray) -> Dict:
        """
        Detect orange marker in frame.
        
        Args:
            frame: Input BGR frame
            
        Returns:
            Dictionary with detection results:
            {
                'detected': bool,
                'centroid': tuple[int, int] or None,
                'distance_cm': float or None,
                'confidence': float,
                'blob_area': int,
                'bounding_box': tuple[int, int, int, int] or None
            }
        """
        if frame is None or frame.size == 0:
            return self._empty_result()
        
        try:
            # Convert BGR to HSV
            hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
            
            # Color threshold
            mask = cv2.inRange(hsv, self.hsv_min, self.hsv_max)
            
            # Morphological operations to remove noise
            mask = cv2.erode(mask, self.kernel, iterations=1)
            mask = cv2.dilate(mask, self.kernel, iterations=2)
            
            # Find contours
            contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            
            if not contours:
                self.prev_centroid = None
                self.stable_detections = 0
                return self._empty_result()
            
            # Filter contours by area
            valid_contours = [
                c for c in contours
                if self.min_area <= cv2.contourArea(c) <= self.max_area
            ]
            
            if not valid_contours:
                self.prev_centroid = None
                self.stable_detections = 0
                return self._empty_result()
            
            # Select largest contour
            largest_contour = max(valid_contours, key=cv2.contourArea)
            area = cv2.contourArea(largest_contour)
            
            # Calculate moments for centroid
            M = cv2.moments(largest_contour)
            if M["m00"] == 0:
                return self._empty_result()
            
            cx = int(M["m10"] / M["m00"])
            cy = int(M["m01"] / M["m00"])
            centroid = (cx, cy)
            
            # Calculate bounding box
            x, y, w, h = cv2.boundingRect(largest_contour)
            bounding_box = (x, y, w, h)
            
            # Estimate distance
            distance_cm = self._estimate_distance(area)
            
            # Calculate confidence
            confidence = self._calculate_confidence(area, largest_contour, centroid)
            
            # Check stability
            if self.prev_centroid is not None:
                distance_moved = math.sqrt(
                    (centroid[0] - self.prev_centroid[0])**2 +
                    (centroid[1] - self.prev_centroid[1])**2
                )
                if distance_moved < 50:  # Pixels
                    self.stable_detections += 1
                else:
                    self.stable_detections = 0
            else:
                self.stable_detections = 1
            
            self.prev_centroid = centroid
            
            return {
                'detected': True,
                'centroid': centroid,
                'distance_cm': distance_cm,
                'confidence': confidence,
                'blob_area': int(area),
                'bounding_box': bounding_box
            }
            
        except Exception as e:
            logger.error(f"Tracking error: {e}", exc_info=True)
            return self._empty_result()
    
    def _estimate_distance(self, blob_area: float) -> float:
        """
        Estimate distance from blob area.
        
        Args:
            blob_area: Blob area in pixels
            
        Returns:
            Estimated distance in cm
        """
        if blob_area <= 0:
            return 0.0
        
        # Simple inverse square relationship
        # distance = calibration_factor / sqrt(area)
        distance = self.distance_calibration_factor / math.sqrt(blob_area)
        
        return max(0.0, distance)
    
    def _calculate_confidence(
        self,
        area: float,
        contour: np.ndarray,
        centroid: Tuple[int, int]
    ) -> float:
        """
        Calculate detection confidence score.
        
        Args:
            area: Blob area
            contour: Detected contour
            centroid: Centroid coordinates
            
        Returns:
            Confidence score 0.0 to 1.0
        """
        confidence = 0.5  # Base confidence
        
        # Area-based confidence (prefer medium-sized blobs)
        if self.min_area <= area <= self.max_area:
            area_ratio = (area - self.min_area) / (self.max_area - self.min_area)
            # Prefer middle range
            if 0.3 <= area_ratio <= 0.7:
                confidence += 0.2
            else:
                confidence += 0.1
        
        # Circularity check
        perimeter = cv2.arcLength(contour, True)
        if perimeter > 0:
            circularity = 4 * math.pi * area / (perimeter * perimeter)
            if circularity > 0.7:  # More circular = more confident
                confidence += 0.2
            elif circularity > 0.5:
                confidence += 0.1
        
        # Stability bonus
        if self.stable_detections >= 3:
            confidence += 0.1
        
        return min(1.0, confidence)
    
    def _empty_result(self) -> Dict:
        """Return empty detection result."""
        return {
            'detected': False,
            'centroid': None,
            'distance_cm': None,
            'confidence': 0.0,
            'blob_area': 0,
            'bounding_box': None
        }
    
    def update_hsv_range(self, hsv_min: list[int], hsv_max: list[int]) -> None:
        """
        Update HSV color range.
        
        Args:
            hsv_min: New minimum HSV values
            hsv_max: New maximum HSV values
        """
        self.hsv_min = np.array(hsv_min)
        self.hsv_max = np.array(hsv_max)
        logger.info(f"HSV range updated: min={hsv_min}, max={hsv_max}")
    
    def calibrate_distance(
        self,
        known_distances: list[float],
        measured_areas: list[float]
    ) -> None:
        """
        Calibrate distance estimation using known measurements.
        
        Args:
            known_distances: List of known distances in cm
            measured_areas: List of corresponding blob areas in pixels
        """
        if len(known_distances) != len(measured_areas) or len(known_distances) < 2:
            logger.warning("Insufficient calibration data")
            return
        
        # Calculate calibration factor using least squares
        # distance = factor / sqrt(area)
        # factor = distance * sqrt(area)
        factors = [
            dist * math.sqrt(area)
            for dist, area in zip(known_distances, measured_areas)
        ]
        
        self.distance_calibration_factor = sum(factors) / len(factors)
        logger.info(f"Distance calibration updated: factor={self.distance_calibration_factor:.2f}")



