# Color Detection Improvements & Custom Color Feature

## Summary of Changes

This document outlines all the improvements made to the color detection system and the new custom color feature.

---

## 1. Enhanced Color Detection Algorithm

### Improved Morphological Operations (`backend/modules/tracking.py`)

**Changes:**
- Added multiple kernel sizes (3x3, 5x5, 7x7) for better noise filtering
- Implemented 4-stage morphological filtering pipeline:
  1. Small opening (3x3) - removes tiny noise
  2. Medium closing (5x5) - fills small gaps
  3. Medium opening (5x5) - smooths boundaries
  4. Small dilation (3x3) - slightly expands detected region

**Benefits:**
- Better noise rejection
- More stable detections
- Improved performance in varying lighting conditions

### Pre-Processing Filters

**Added Options:**
- **Gaussian Blur** (enabled by default): Reduces noise before color detection
- **Bilateral Filter** (optional): Preserves edges while reducing noise (more expensive)

**Configuration:**
```python
self.use_gaussian_blur = True        # Enabled by default
self.use_bilateral_filter = False    # Optional, more expensive
```

---

## 2. Enhanced Color Ranges (`backend/config.py`)

### Improved Existing Colors

All color ranges have been widened and optimized for better detection:

| Color | Old HSV Range | New HSV Range | Improvement |
|-------|--------------|---------------|-------------|
| Orange | H: 5-20, S: 150-255, V: 150-255 | H: 3-25, S: 100-255, V: 100-255 | Wider hue, lower thresholds |
| Red | H: 0-10, S: 120-255, V: 120-255 | H: 0-10, S: 100-255, V: 80-255 | Better dim light detection |
| Blue | H: 100-130, S: 100-255, V: 80-255 | H: 95-135, S: 80-255, V: 60-255 | Wider range |
| Green | H: 40-85, S: 80-255, V: 80-255 | H: 35-90, S: 60-255, V: 60-255 | Enhanced detection |
| Yellow | H: 20-35, S: 100-255, V: 100-255 | H: 20-40, S: 80-255, V: 80-255 | Better range |
| Purple | H: 130-160, S: 80-255, V: 80-255 | H: 125-165, S: 60-255, V: 60-255 | Widened |
| Black | H: 0-180, S: 0-255, V: 0-40 | H: 0-180, S: 0-255, V: 0-50 | Slightly increased |
| Brown | H: 5-25, S: 50-200, V: 30-180 | H: 5-25, S: 40-220, V: 20-200 | Enhanced |

### New Colors Added

**Red Wrap** (for dark red tones):
- HSV: H: 170-180, S: 100-255, V: 80-255
- Emoji: 🔴

**Pink**:
- HSV: H: 145-170, S: 40-255, V: 80-255
- Emoji: 🩷

**Cyan**:
- HSV: H: 85-100, S: 60-255, V: 60-255
- Emoji: 🩵

**White**:
- HSV: H: 0-180, S: 0-30, V: 200-255
- Emoji: ⚪

**Total Colors Available: 12** (previously 8)

---

## 3. Custom Color Feature

### Backend Implementation

#### New Method: `extract_dominant_color_from_image()` (`backend/modules/tracking.py`)

Uses **K-means clustering** to extract the dominant color from an uploaded image:

```python
@staticmethod
def extract_dominant_color_from_image(image_data: np.ndarray, num_clusters: int = 3) -> Dict
```

**Features:**
- Automatic image resizing for performance (max 400px)
- K-means clustering with 3 color clusters
- Finds most dominant cluster
- Converts BGR → HSV
- Generates HSV range with dynamic tolerance based on color saturation
- Returns: `hsv_min`, `hsv_max`, `dominant_bgr`, `dominant_hsv`

**Dynamic Tolerance Algorithm:**
```python
h_tolerance = 15 if s > 50 else 20    # Wider range for less saturated colors
s_tolerance = 40 if s > 100 else 60
v_tolerance = 40 if v > 100 else 60
```

#### New Method: `set_custom_color()` (`backend/modules/tracking.py`)

Sets custom HSV range for tracking:
```python
def set_custom_color(self, hsv_min: list[int], hsv_max: list[int]) -> None
```

#### New API Endpoint: `/api/color/extract` (`backend/modules/server.py`)

**Method:** POST

**Request Body:**
```json
{
  "image": "base64_encoded_image_data"
}
```

**Response:**
```json
{
  "status": "success",
  "message": "Custom color extracted and set successfully",
  "color_data": {
    "hsv_min": [10, 80, 80],
    "hsv_max": [30, 200, 200],
    "dominant_bgr": [50, 100, 200],
    "dominant_hsv": [20, 150, 150]
  }
}
```

**Features:**
- Accepts base64-encoded images
- Automatically removes data URL prefix
- Decodes and processes image with OpenCV
- Extracts dominant color using K-means
- Sets as active tracking color
- Broadcasts `color_changed` event to all connected clients

---

### Frontend Implementation

#### New Component: `CustomColorUpload` (`frontend/components/custom-color-upload.tsx`)

**Features:**
- Image file selection with drag-and-drop support
- File validation (type and size < 5MB)
- Live image preview
- Real-time color extraction status
- Visual display of extracted color with RGB/HSV values
- Shows HSV min/max ranges used for tracking
- Clear/reset functionality

**UI Components:**
- Upload button with loading state
- Image preview with success indicator
- Color swatch display
- RGB and HSV value display
- HSV range information
- Clear button

**Integration:**
- Added to Robot Control page (`frontend/app/robot-control/page.tsx`)
- Positioned between "Tracking Color" selector and "Emergency Stop"
- Fully responsive design matching existing UI style

---

## 4. How to Use Custom Color Feature

### Step-by-Step Guide:

1. **Navigate to Robot Control Page**
   - Ensure the robot is connected

2. **Scroll to "CUSTOM COLOR" Section**
   - Located below the color selector

3. **Upload an Image**
   - Click "Upload Image" button
   - Select an image containing the color/object you want to track
   - Maximum file size: 5MB
   - Supported formats: PNG, JPG, JPEG, etc.

4. **View Extracted Color**
   - Preview of uploaded image appears
   - Dominant color is displayed as a color swatch
   - RGB and HSV values are shown
   - HSV detection range is displayed

5. **Start Tracking**
   - The custom color is automatically set as the active tracking color
   - Switch to "Autonomous" mode to begin following
   - The robot will now track objects matching the extracted color

6. **Clear/Reset**
   - Click "Clear" button to remove the custom color
   - Select a preset color from the color selector if needed

---

## 5. Technical Improvements Summary

### Performance Enhancements:
- Reduced false positives through better morphological filtering
- Faster processing with optimized kernel sizes
- Better stability detection

### Robustness Improvements:
- Handles varying lighting conditions better
- More lenient color ranges for real-world scenarios
- Dynamic tolerance based on color characteristics

### User Experience:
- 12 preset colors (up from 8)
- Custom color extraction from any image
- Visual feedback for color extraction
- Seamless integration with existing UI

---

## 6. Testing Recommendations

### Test Scenarios:

1. **Preset Color Detection:**
   - Test all 12 preset colors in different lighting
   - Verify wider HSV ranges improve detection
   - Check for false positives

2. **Custom Color Upload:**
   - Upload images with various dominant colors
   - Test with different lighting conditions in images
   - Verify HSV range calculation is appropriate
   - Test with complex images (multiple colors)

3. **Edge Cases:**
   - Very bright/dark images
   - Low saturation colors (grey, pastel)
   - Multiple dominant colors in image
   - Small/large file sizes
   - Invalid file types

4. **Integration Testing:**
   - Switch between preset and custom colors
   - Test tracking stability with custom colors
   - Verify color changes are broadcast correctly
   - Test autonomous following with custom colors

---

## 7. Future Enhancement Ideas

1. **Multi-Color Tracking:**
   - Track multiple colors simultaneously
   - Priority-based color selection

2. **Adaptive Thresholding:**
   - Automatically adjust HSV ranges based on lighting
   - Use histogram equalization

3. **Region-of-Interest Selection:**
   - Allow user to select specific area of image for color extraction
   - Click on image to select exact color

4. **Color History:**
   - Save previously used custom colors
   - Quick access to recent custom colors

5. **Advanced Filters:**
   - CLAHE (Contrast Limited Adaptive Histogram Equalization)
   - Color space conversion options (Lab, YCrCb)

---

## 8. Configuration Options

### Enable/Disable Filters (`backend/modules/tracking.py`):

```python
# In ColorTracker.__init__()
self.use_gaussian_blur = True        # Enable Gaussian blur
self.use_bilateral_filter = False    # Enable bilateral filter (more expensive)
self.adaptive_threshold = False      # Reserved for future enhancement
```

### Adjust Morphological Kernels:

```python
# Modify kernel sizes if needed
self.kernel_small = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
self.kernel_medium = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
self.kernel_large = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
```

### Customize K-means Clustering:

```python
# In extract_dominant_color_from_image()
num_clusters = 3  # Increase for images with many colors
```

---

## Files Modified

### Backend:
1. `backend/config.py` - Enhanced color ranges, added new colors
2. `backend/modules/tracking.py` - Improved filtering, added custom color methods
3. `backend/modules/server.py` - Added `/api/color/extract` endpoint

### Frontend:
1. `frontend/components/custom-color-upload.tsx` - New component (created)
2. `frontend/app/robot-control/page.tsx` - Integrated custom color upload

---

## Conclusion

These improvements significantly enhance the robot's color detection capabilities:

✅ **Better Detection:** Improved morphological operations and wider HSV ranges
✅ **More Colors:** 12 preset colors (up from 8)
✅ **Custom Colors:** Extract and track any color from uploaded images
✅ **Robust:** Better handling of varying lighting conditions
✅ **User-Friendly:** Simple image upload interface
✅ **Real-time:** Instant color extraction and tracking

The custom color feature enables tracking of any object by simply uploading a photo of it!
