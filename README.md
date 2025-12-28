# Threat Detector PWA

A Progressive Web App that uses AI-powered person detection to alert you when someone is approaching from behind. Mount your phone with the camera facing backward to detect potential threats and receive haptic feedback warnings.

## Features

- **Real-time Person Detection**: Uses TensorFlow.js with COCO-SSD model for accurate person detection
- **Smart Tracking**: Maintains consistent identity as people move across frames
- **Threat Scoring**: Calculates threat level based on:
  - Approach velocity (how fast someone is moving toward you)
  - Proximity (how close they are)
  - Trajectory (whether they're heading toward you)
- **Haptic Alerts**: Vibration patterns that intensify with threat level
- **Audio Alerts**: Optional sound alerts (off by default)
- **PWA Support**: Install on your home screen for fullscreen experience
- **Configurable Settings**: Adjust detection sensitivity, alert thresholds, and display options

## Quick Start

### Local Development

1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/threat-detector.git
   cd threat-detector
   ```

2. Serve the files locally (HTTPS required for camera access):

   **Using Python:**
   ```bash
   # Python 3
   python -m http.server 8000

   # For HTTPS (required for camera on non-localhost)
   # Use a tool like mkcert for local HTTPS
   ```

   **Using Node.js:**
   ```bash
   npx serve
   ```

   **Using PHP:**
   ```bash
   php -S localhost:8000
   ```

3. Open `http://localhost:8000` in your browser

### Note on HTTPS

Camera access requires either:
- `localhost` (works with HTTP)
- HTTPS on any other domain

For production, always deploy to an HTTPS-enabled host.

## Deployment

### Vercel (Recommended)

1. Push your code to GitHub

2. Connect to Vercel:
   - Go to [vercel.com](https://vercel.com)
   - Import your GitHub repository
   - Deploy (no configuration needed)

3. Your app will be available at `https://your-project.vercel.app`

**Or use the Vercel CLI:**
```bash
npm i -g vercel
vercel
```

### Netlify

1. Drag and drop the project folder to [netlify.com/drop](https://app.netlify.com/drop)

2. Or connect your GitHub repository:
   - Go to [netlify.com](https://netlify.com)
   - Click "New site from Git"
   - Select your repository
   - Deploy

### GitHub Pages

1. Push your code to GitHub

2. Go to repository Settings > Pages

3. Set source to "Deploy from a branch"

4. Select your branch (main) and folder (/ root)

5. Your app will be available at `https://username.github.io/threat-detector`

## Usage

1. **Allow Camera Access**: Grant permission when prompted

2. **Mount Your Phone**: Position your phone with the rear camera facing behind you
   - Use a phone holder, lanyard, or pocket mount
   - Ensure the camera has a clear view

3. **Start Detection**: The app automatically begins detecting people

4. **Interpret Alerts**:
   - **Green boxes**: Safe distance, no threat
   - **Yellow boxes**: Caution, someone approaching
   - **Orange boxes**: Warning, getting closer
   - **Red boxes**: Danger, very close

5. **Vibration Patterns**:
   - Low threat: Single short vibration every 2 seconds
   - Medium threat: Double vibration every 1 second
   - High threat: Triple vibration every 500ms
   - Critical: Continuous pulsing

## Settings

Access settings via the gear icon:

### Detection
- **Confidence Threshold**: How certain the AI must be (0.3-0.9)
- **Alert Threshold**: Minimum threat score to trigger alerts (0.3-0.9)

### Threat Weights
Adjust how different factors contribute to threat score:
- **Approach Velocity**: Weight for speed of approach
- **Proximity**: Weight for current distance
- **Trajectory**: Weight for movement direction

### Display
- **Show Bounding Boxes**: Toggle detection boxes
- **Show Threat Scores**: Toggle score display
- **Show Trajectories**: Toggle movement trails

### Alerts
- **Enable Vibration**: Toggle haptic feedback
- **Enable Audio**: Toggle sound alerts
- **Test Vibration**: Feel the vibration pattern

## Technical Details

### File Structure
```
threat-detector/
├── index.html              # Main HTML
├── manifest.json           # PWA manifest
├── css/
│   └── styles.css          # Styling
├── js/
│   ├── app.js              # Main application
│   ├── camera.js           # Camera management
│   ├── detector.js         # TensorFlow.js detection
│   ├── tracker.js          # Person tracking
│   ├── threatScorer.js     # Threat calculation
│   ├── alertManager.js     # Vibration/audio alerts
│   └── ui.js               # UI management
└── icons/
    ├── icon-192.png        # PWA icon
    └── icon-512.png        # PWA icon
```

### Browser Support
- Chrome 60+ (Android & Desktop)
- Safari 11+ (iOS & macOS)
- Firefox 63+
- Edge 79+

### Performance
- Target: 15-30 FPS detection
- Model: COCO-SSD (lite_mobilenet_v2)
- Adaptive detection rate based on device performance

## Troubleshooting

### Camera not working
- Ensure you're using HTTPS (or localhost)
- Check camera permissions in browser settings
- Try refreshing the page
- Close other apps using the camera

### Poor performance
- Reduce ambient lighting for better detection
- Close background apps
- Try a device with a better CPU
- Lower the detection confidence threshold

### Vibration not working
- Check if device supports vibration API
- Ensure vibration is enabled in settings
- Some browsers require user interaction first
- Check device vibration/silent mode settings

## Privacy

- All processing happens locally on your device
- No video or images are uploaded
- No data is stored or transmitted
- Camera feed is only used for real-time detection

## License

MIT License - feel free to use, modify, and distribute.

## Contributing

Contributions welcome! Please open an issue or PR.

---

Built with TensorFlow.js, COCO-SSD, and modern web APIs.
