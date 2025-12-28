/**
 * Person Detector
 * Uses TensorFlow.js with COCO-SSD model for person detection
 */
class PersonDetector {
    constructor() {
        this.model = null;
        this.isLoading = false;
        this.isRunning = false;
        this.confidenceThreshold = 0.5;
        this.lastInferenceTime = 0;
        this.inferenceInProgress = false;
        this.avgInferenceTime = 0;
        this.inferenceTimes = [];
    }

    /**
     * Load the COCO-SSD model
     * @param {Function} onProgress - Progress callback
     * @returns {Promise}
     */
    async loadModel(onProgress) {
        if (this.model) {
            return this.model;
        }

        if (this.isLoading) {
            // Wait for existing load to complete
            while (this.isLoading) {
                await new Promise(resolve => setTimeout(resolve, 100));
            }
            return this.model;
        }

        this.isLoading = true;

        try {
            if (onProgress) onProgress('Loading TensorFlow.js...');

            // Wait for TensorFlow.js to be ready
            await tf.ready();

            if (onProgress) onProgress('Loading detection model...');

            // Load COCO-SSD model
            // Using 'lite_mobilenet_v2' for better mobile performance
            this.model = await cocoSsd.load({
                base: 'lite_mobilenet_v2'
            });

            if (onProgress) onProgress('Model loaded successfully');

            console.log('COCO-SSD model loaded');
            return this.model;
        } catch (error) {
            console.error('Failed to load model:', error);
            throw new Error('Failed to load detection model. Please check your internet connection.');
        } finally {
            this.isLoading = false;
        }
    }

    /**
     * Check if model is ready
     * @returns {boolean}
     */
    isReady() {
        return this.model !== null;
    }

    /**
     * Set confidence threshold
     * @param {number} threshold - Value between 0 and 1
     */
    setConfidenceThreshold(threshold) {
        this.confidenceThreshold = Math.max(0, Math.min(1, threshold));
    }

    /**
     * Detect persons in video frame
     * @param {HTMLVideoElement} video
     * @returns {Promise<Array>} Detected persons
     */
    async detect(video) {
        if (!this.model || this.inferenceInProgress) {
            return null; // Skip if model not loaded or previous inference still running
        }

        if (!video || video.readyState < 2) {
            return null;
        }

        this.inferenceInProgress = true;
        const startTime = performance.now();

        try {
            // Run detection
            const predictions = await this.model.detect(video);

            // Calculate inference time
            this.lastInferenceTime = Math.round(performance.now() - startTime);
            this.updateAverageInferenceTime(this.lastInferenceTime);

            // Filter for persons only and apply confidence threshold
            const persons = predictions
                .filter(pred => pred.class === 'person' && pred.score >= this.confidenceThreshold)
                .map(pred => this.normalizePrediction(pred, video.videoWidth, video.videoHeight));

            return persons;
        } catch (error) {
            console.error('Detection error:', error);
            return [];
        } finally {
            this.inferenceInProgress = false;
        }
    }

    /**
     * Normalize prediction coordinates to 0-1 range
     * @param {Object} prediction
     * @param {number} videoWidth
     * @param {number} videoHeight
     * @returns {Object}
     */
    normalizePrediction(prediction, videoWidth, videoHeight) {
        const [x, y, width, height] = prediction.bbox;

        return {
            confidence: prediction.score,
            bbox: {
                x: x / videoWidth,
                y: y / videoHeight,
                width: width / videoWidth,
                height: height / videoHeight,
                // Absolute values for drawing
                absX: x,
                absY: y,
                absWidth: width,
                absHeight: height
            },
            center: {
                x: (x + width / 2) / videoWidth,
                y: (y + height / 2) / videoHeight
            },
            area: (width * height) / (videoWidth * videoHeight)
        };
    }

    /**
     * Update average inference time
     * @param {number} time
     */
    updateAverageInferenceTime(time) {
        this.inferenceTimes.push(time);

        // Keep last 30 measurements
        if (this.inferenceTimes.length > 30) {
            this.inferenceTimes.shift();
        }

        this.avgInferenceTime = Math.round(
            this.inferenceTimes.reduce((a, b) => a + b, 0) / this.inferenceTimes.length
        );
    }

    /**
     * Get last inference time
     * @returns {number} Time in milliseconds
     */
    getLastInferenceTime() {
        return this.lastInferenceTime;
    }

    /**
     * Get average inference time
     * @returns {number} Time in milliseconds
     */
    getAverageInferenceTime() {
        return this.avgInferenceTime;
    }

    /**
     * Dispose of model resources
     */
    dispose() {
        if (this.model) {
            // COCO-SSD doesn't have explicit dispose, but we can clear reference
            this.model = null;
        }
    }
}

// Export for use in other modules
window.PersonDetector = PersonDetector;
