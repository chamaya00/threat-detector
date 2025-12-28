/**
 * Camera Manager
 * Handles camera access, stream management, and frame capture
 */
class CameraManager {
    constructor() {
        this.video = null;
        this.stream = null;
        this.facingMode = 'environment'; // Prefer rear camera
        this.isRunning = false;
        this.onFrame = null;
        this.frameRequestId = null;
        this.lastFrameTime = 0;
        this.frameCount = 0;
        this.fps = 0;
        this.fpsUpdateInterval = null;
    }

    /**
     * Initialize camera manager with video element
     * @param {HTMLVideoElement} videoElement
     */
    init(videoElement) {
        this.video = videoElement;
    }

    /**
     * Check if camera API is supported
     * @returns {boolean}
     */
    isSupported() {
        return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
    }

    /**
     * Get camera constraints based on current settings
     * @returns {Object} Media constraints
     */
    getConstraints() {
        return {
            video: {
                facingMode: { ideal: this.facingMode },
                width: { ideal: 1280, min: 640 },
                height: { ideal: 720, min: 480 },
                frameRate: { ideal: 30, min: 15 }
            },
            audio: false
        };
    }

    /**
     * Start camera stream
     * @returns {Promise<MediaStream>}
     */
    async start() {
        if (!this.isSupported()) {
            throw new Error('Camera API not supported in this browser');
        }

        try {
            // Stop any existing stream
            this.stop();

            // Request camera access
            this.stream = await navigator.mediaDevices.getUserMedia(this.getConstraints());

            // Attach stream to video element
            this.video.srcObject = this.stream;

            // Wait for video to be ready
            await new Promise((resolve, reject) => {
                this.video.onloadedmetadata = () => {
                    this.video.play()
                        .then(resolve)
                        .catch(reject);
                };
                this.video.onerror = reject;
            });

            this.isRunning = true;
            this.startFPSCounter();
            this.startFrameLoop();

            return this.stream;
        } catch (error) {
            this.handleError(error);
            throw error;
        }
    }

    /**
     * Stop camera stream
     */
    stop() {
        this.isRunning = false;

        if (this.frameRequestId) {
            cancelAnimationFrame(this.frameRequestId);
            this.frameRequestId = null;
        }

        if (this.fpsUpdateInterval) {
            clearInterval(this.fpsUpdateInterval);
            this.fpsUpdateInterval = null;
        }

        if (this.stream) {
            this.stream.getTracks().forEach(track => track.stop());
            this.stream = null;
        }

        if (this.video) {
            this.video.srcObject = null;
        }
    }

    /**
     * Flip camera (switch between front and back)
     */
    async flipCamera() {
        this.facingMode = this.facingMode === 'environment' ? 'user' : 'environment';

        if (this.isRunning) {
            await this.start();
        }
    }

    /**
     * Get current video dimensions
     * @returns {Object} { width, height }
     */
    getDimensions() {
        if (!this.video) {
            return { width: 0, height: 0 };
        }
        return {
            width: this.video.videoWidth,
            height: this.video.videoHeight
        };
    }

    /**
     * Get video element for frame capture
     * @returns {HTMLVideoElement}
     */
    getVideoElement() {
        return this.video;
    }

    /**
     * Check if video is ready for processing
     * @returns {boolean}
     */
    isReady() {
        return this.isRunning &&
               this.video &&
               this.video.readyState >= 2 &&
               this.video.videoWidth > 0;
    }

    /**
     * Start frame loop for continuous processing
     */
    startFrameLoop() {
        const processFrame = (timestamp) => {
            if (!this.isRunning) return;

            this.frameCount++;

            if (this.isReady() && this.onFrame) {
                this.onFrame(this.video, timestamp);
            }

            this.frameRequestId = requestAnimationFrame(processFrame);
        };

        this.frameRequestId = requestAnimationFrame(processFrame);
    }

    /**
     * Start FPS counter
     */
    startFPSCounter() {
        this.frameCount = 0;
        this.fps = 0;

        this.fpsUpdateInterval = setInterval(() => {
            this.fps = this.frameCount;
            this.frameCount = 0;
        }, 1000);
    }

    /**
     * Get current FPS
     * @returns {number}
     */
    getFPS() {
        return this.fps;
    }

    /**
     * Set frame callback
     * @param {Function} callback
     */
    setFrameCallback(callback) {
        this.onFrame = callback;
    }

    /**
     * Handle camera errors
     * @param {Error} error
     */
    handleError(error) {
        let message = 'Failed to access camera';

        if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
            message = 'Camera permission denied. Please allow camera access and try again.';
        } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
            message = 'No camera found. Please connect a camera and try again.';
        } else if (error.name === 'NotReadableError' || error.name === 'TrackStartError') {
            message = 'Camera is in use by another application. Please close other apps using the camera.';
        } else if (error.name === 'OverconstrainedError') {
            message = 'Camera does not support the requested resolution.';
        } else if (error.name === 'NotSupportedError') {
            message = 'Camera access requires HTTPS connection.';
        }

        console.error('Camera error:', error.name, error.message);
        return message;
    }

    /**
     * Check camera permission status
     * @returns {Promise<string>} 'granted', 'denied', or 'prompt'
     */
    async checkPermission() {
        if (!navigator.permissions) {
            return 'prompt'; // Assume we need to ask
        }

        try {
            const result = await navigator.permissions.query({ name: 'camera' });
            return result.state;
        } catch (error) {
            return 'prompt';
        }
    }

    /**
     * Get list of available cameras
     * @returns {Promise<Array>}
     */
    async getAvailableCameras() {
        if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
            return [];
        }

        try {
            const devices = await navigator.mediaDevices.enumerateDevices();
            return devices.filter(device => device.kind === 'videoinput');
        } catch (error) {
            console.error('Failed to enumerate devices:', error);
            return [];
        }
    }
}

// Export for use in other modules
window.CameraManager = CameraManager;
