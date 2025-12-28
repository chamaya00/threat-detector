/**
 * Threat Detector Application
 * Main entry point that coordinates all modules
 */
class ThreatDetectorApp {
    constructor() {
        // Module instances
        this.camera = new CameraManager();
        this.detector = new PersonDetector();
        this.tracker = new PersonTracker();
        this.threatScorer = new ThreatScorer();
        this.alertManager = new AlertManager();
        this.ui = new UIManager();

        // State
        this.isRunning = false;
        this.detectionLoopId = null;
        this.lastDetectionTime = 0;
        this.detectionInterval = 100; // Run detection every 100ms (10 FPS)
        this.fpsHistory = [];

        // Bind methods
        this.onFrame = this.onFrame.bind(this);
        this.onSettingsChange = this.onSettingsChange.bind(this);
    }

    /**
     * Initialize the application
     */
    async init() {
        try {
            // Initialize UI
            this.ui.init();
            this.ui.showLoading('Initializing...');
            this.ui.onSettingsChange = this.onSettingsChange;

            // Setup button event listeners
            this.setupEventListeners();

            // Load the detection model
            this.ui.updateLoadingStatus('Loading AI model...');
            await this.detector.loadModel((status) => {
                this.ui.updateLoadingStatus(status);
            });

            // Apply initial settings
            this.applySettings();

            // Check camera support
            if (!this.camera.isSupported()) {
                throw new Error('Camera API not supported in this browser');
            }

            // Check camera permission
            const permission = await this.camera.checkPermission();

            this.ui.hideLoading();

            if (permission === 'granted') {
                // Auto-start camera
                await this.startCamera();
            } else {
                // Show permission prompt
                this.ui.showPermissionPrompt();
            }

        } catch (error) {
            console.error('Initialization error:', error);
            this.ui.hideLoading();
            this.ui.showError(error.message || 'Failed to initialize application');
        }
    }

    /**
     * Setup event listeners for buttons
     */
    setupEventListeners() {
        // Camera permission button
        const requestCameraBtn = document.getElementById('request-camera-btn');
        requestCameraBtn?.addEventListener('click', () => this.startCamera());

        // Retry button
        const retryBtn = document.getElementById('retry-btn');
        retryBtn?.addEventListener('click', () => this.startCamera());

        // Flip camera button
        const flipCameraBtn = document.getElementById('flip-camera-btn');
        flipCameraBtn?.addEventListener('click', () => this.flipCamera());

        // Test vibration button
        const testVibrationBtn = document.getElementById('test-vibration-btn');
        testVibrationBtn?.addEventListener('click', () => {
            this.alertManager.testVibration();
        });

        // Handle visibility change (pause when tab hidden)
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                this.pause();
            } else if (this.camera.stream) {
                this.resume();
            }
        });

        // Handle orientation change
        window.addEventListener('orientationchange', () => {
            setTimeout(() => {
                this.ui.resizeCanvas();
            }, 100);
        });
    }

    /**
     * Start camera and detection
     */
    async startCamera() {
        try {
            this.ui.hideError();
            this.ui.hidePermissionPrompt();
            this.ui.showLoading('Starting camera...');

            // Initialize camera with video element
            const video = document.getElementById('video');
            this.camera.init(video);

            // Start camera
            await this.camera.start();

            this.ui.hideLoading();

            // Update resolution display
            const dims = this.camera.getDimensions();
            this.ui.updatePerformanceStats({
                resolution: `${dims.width}x${dims.height}`
            });

            // Resize canvas
            this.ui.resizeCanvas();

            // Start detection loop
            this.startDetection();

        } catch (error) {
            console.error('Camera start error:', error);
            this.ui.hideLoading();
            const message = this.camera.handleError(error);
            this.ui.showError(message);
        }
    }

    /**
     * Start the detection loop
     */
    startDetection() {
        if (this.isRunning) return;

        this.isRunning = true;

        // Set frame callback for rendering
        this.camera.setFrameCallback(this.onFrame);

        // Start detection loop (decoupled from render)
        this.runDetectionLoop();
    }

    /**
     * Run detection at fixed interval
     */
    runDetectionLoop() {
        if (!this.isRunning) return;

        const now = performance.now();

        // Check if enough time has passed since last detection
        if (now - this.lastDetectionTime >= this.detectionInterval) {
            this.lastDetectionTime = now;
            this.performDetection();
        }

        // Schedule next iteration
        this.detectionLoopId = setTimeout(() => {
            this.runDetectionLoop();
        }, 16); // ~60fps check rate, actual detection at detectionInterval
    }

    /**
     * Perform person detection
     */
    async performDetection() {
        if (!this.camera.isReady()) return;

        const video = this.camera.getVideoElement();
        const detections = await this.detector.detect(video);

        if (detections === null) return; // Skipped (inference in progress)

        // Update tracker
        const tracks = this.tracker.update(detections);

        // Calculate threat scores
        let maxThreat = 0;
        for (const track of tracks) {
            track.threatScore = this.threatScorer.calculateThreatScore(track);
            maxThreat = Math.max(maxThreat, track.threatScore);
        }

        // Process alerts
        this.alertManager.processAlert(maxThreat);

        // Update alert status
        const alertLevel = this.alertManager.getAlertLevel(maxThreat);
        this.ui.updateAlertStatus(alertLevel, maxThreat);

        // Update status bar
        this.ui.updateStatus({
            personCount: tracks.length,
            inferenceTime: this.detector.getLastInferenceTime()
        });

        // Update performance stats
        this.ui.updatePerformanceStats({
            avgInference: this.detector.getAverageInferenceTime(),
            trackedIds: this.tracker.getTrackCount()
        });
    }

    /**
     * Frame callback (called on each animation frame)
     */
    onFrame(video, timestamp) {
        // Update FPS display
        this.updateFPS();

        // Draw overlays
        const tracks = this.tracker.getTracks();
        this.ui.drawOverlays(tracks, this.threatScorer);
    }

    /**
     * Update FPS counter
     */
    updateFPS() {
        const fps = this.camera.getFPS();
        this.fpsHistory.push(fps);

        if (this.fpsHistory.length > 10) {
            this.fpsHistory.shift();
        }

        const avgFps = Math.round(
            this.fpsHistory.reduce((a, b) => a + b, 0) / this.fpsHistory.length
        );

        this.ui.updateStatus({ fps: fps });
        this.ui.updatePerformanceStats({ avgFps: avgFps });

        // Adaptive detection rate based on performance
        if (avgFps < 10 && this.detectionInterval < 200) {
            this.detectionInterval = 200; // Slow down detection if FPS is low
        } else if (avgFps > 20 && this.detectionInterval > 100) {
            this.detectionInterval = 100; // Speed up if performance is good
        }
    }

    /**
     * Handle settings changes
     */
    onSettingsChange(key, value) {
        switch (key) {
            case 'confidenceThreshold':
                this.detector.setConfidenceThreshold(value);
                break;

            case 'alertThreshold':
                this.alertManager.setAlertThreshold(value);
                break;

            case 'approachWeight':
            case 'proximityWeight':
            case 'trajectoryWeight':
                this.updateThreatWeights();
                break;

            case 'vibrationEnabled':
                this.alertManager.setVibrationEnabled(value);
                break;

            case 'audioEnabled':
                this.alertManager.setAudioEnabled(value);
                break;
        }
    }

    /**
     * Update threat scoring weights from UI
     */
    updateThreatWeights() {
        const settings = this.ui.getSettings();
        this.threatScorer.setWeights({
            approach: settings.approachWeight,
            proximity: settings.proximityWeight,
            trajectory: settings.trajectoryWeight
        });
    }

    /**
     * Apply all settings from UI
     */
    applySettings() {
        const settings = this.ui.getSettings();

        this.detector.setConfidenceThreshold(settings.confidenceThreshold);
        this.alertManager.setAlertThreshold(settings.alertThreshold);
        this.alertManager.setVibrationEnabled(settings.enableVibration);
        this.alertManager.setAudioEnabled(settings.enableAudio);

        this.threatScorer.setWeights({
            approach: settings.approachWeight,
            proximity: settings.proximityWeight,
            trajectory: settings.trajectoryWeight
        });
    }

    /**
     * Flip camera between front and back
     */
    async flipCamera() {
        try {
            await this.camera.flipCamera();

            // Update resolution display
            const dims = this.camera.getDimensions();
            this.ui.updatePerformanceStats({
                resolution: `${dims.width}x${dims.height}`
            });

            // Clear existing tracks
            this.tracker.clear();

        } catch (error) {
            console.error('Failed to flip camera:', error);
        }
    }

    /**
     * Pause detection
     */
    pause() {
        this.isRunning = false;

        if (this.detectionLoopId) {
            clearTimeout(this.detectionLoopId);
            this.detectionLoopId = null;
        }

        this.alertManager.stopAll();
    }

    /**
     * Resume detection
     */
    resume() {
        if (!this.isRunning && this.camera.isReady()) {
            this.startDetection();
        }
    }

    /**
     * Stop the application
     */
    stop() {
        this.pause();
        this.camera.stop();
        this.tracker.clear();
        this.alertManager.dispose();
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.app = new ThreatDetectorApp();
    window.app.init();
});

// Handle beforeunload
window.addEventListener('beforeunload', () => {
    if (window.app) {
        window.app.stop();
    }
});
