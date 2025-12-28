/**
 * Alert Manager
 * Handles vibration and audio alerts based on threat levels
 */
class AlertManager {
    constructor() {
        // Settings
        this.vibrationEnabled = true;
        this.audioEnabled = false;
        this.alertThreshold = 0.5;

        // Audio context for sound alerts
        this.audioContext = null;
        this.oscillator = null;

        // Alert state
        this.currentLevel = 0; // 0-4 levels
        this.lastAlertTime = 0;
        this.lastLevel = 0;

        // Cooldowns
        this.escalationCooldown = 500;  // 500ms for escalation
        this.deescalationCooldown = 2000; // 2000ms for de-escalation

        // Vibration patterns (ms)
        this.vibrationPatterns = {
            1: [100],                         // Single short
            2: [100, 50, 100],                // Double
            3: [100, 50, 100, 50, 100],       // Triple
            4: [200, 100]                     // Continuous pulse
        };

        // Alert intervals (ms)
        this.alertIntervals = {
            1: 2000,  // Every 2 seconds
            2: 1000,  // Every 1 second
            3: 500,   // Every 500ms
            4: 300    // Continuous pulsing
        };

        // Audio frequencies (Hz)
        this.audioFrequencies = {
            1: 440,   // A4
            2: 587,   // D5
            3: 784,   // G5
            4: 988    // B5
        };

        // Active interval
        this.alertInterval = null;
    }

    /**
     * Initialize audio context (must be called after user interaction)
     */
    initAudio() {
        if (this.audioContext) return;

        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (error) {
            console.warn('Web Audio API not supported:', error);
        }
    }

    /**
     * Check if vibration is supported
     * @returns {boolean}
     */
    isVibrationSupported() {
        return 'vibrate' in navigator;
    }

    /**
     * Set vibration enabled
     * @param {boolean} enabled
     */
    setVibrationEnabled(enabled) {
        this.vibrationEnabled = enabled;

        if (!enabled) {
            this.stopVibration();
        }
    }

    /**
     * Set audio enabled
     * @param {boolean} enabled
     */
    setAudioEnabled(enabled) {
        this.audioEnabled = enabled;

        if (enabled) {
            this.initAudio();
        } else {
            this.stopAudio();
        }
    }

    /**
     * Set alert threshold
     * @param {number} threshold
     */
    setAlertThreshold(threshold) {
        this.alertThreshold = Math.max(0, Math.min(1, threshold));
    }

    /**
     * Get alert level from threat score
     * @param {number} threatScore
     * @returns {number} Level 0-4
     */
    getAlertLevel(threatScore) {
        if (threatScore < this.alertThreshold) return 0;
        if (threatScore < 0.65) return 1;
        if (threatScore < 0.8) return 2;
        if (threatScore < 0.95) return 3;
        return 4;
    }

    /**
     * Process threat score and trigger appropriate alerts
     * @param {number} threatScore
     */
    processAlert(threatScore) {
        const newLevel = this.getAlertLevel(threatScore);
        const now = Date.now();

        // Check if we should update alerts
        const isEscalation = newLevel > this.currentLevel;
        const isDeescalation = newLevel < this.currentLevel;

        const cooldown = isEscalation ? this.escalationCooldown : this.deescalationCooldown;
        const timeSinceLastAlert = now - this.lastAlertTime;

        // Allow immediate escalation, but respect cooldown for de-escalation
        if (newLevel === this.currentLevel) {
            return; // No change needed
        }

        if (isDeescalation && timeSinceLastAlert < cooldown) {
            return; // Still in cooldown
        }

        // Update level
        this.currentLevel = newLevel;
        this.lastAlertTime = now;
        this.lastLevel = newLevel;

        // Update alerts
        this.updateAlerts();
    }

    /**
     * Update active alerts based on current level
     */
    updateAlerts() {
        // Clear existing interval
        if (this.alertInterval) {
            clearInterval(this.alertInterval);
            this.alertInterval = null;
        }

        // Stop alerts if level is 0
        if (this.currentLevel === 0) {
            this.stopVibration();
            this.stopAudio();
            return;
        }

        // Trigger immediate alert
        this.triggerAlert();

        // Set up recurring alerts
        const interval = this.alertIntervals[this.currentLevel];

        this.alertInterval = setInterval(() => {
            this.triggerAlert();
        }, interval);
    }

    /**
     * Trigger a single alert
     */
    triggerAlert() {
        if (this.vibrationEnabled && this.isVibrationSupported()) {
            this.triggerVibration();
        }

        if (this.audioEnabled) {
            this.triggerAudio();
        }
    }

    /**
     * Trigger vibration pattern
     */
    triggerVibration() {
        const pattern = this.vibrationPatterns[this.currentLevel];

        if (pattern) {
            navigator.vibrate(pattern);
        }
    }

    /**
     * Stop vibration
     */
    stopVibration() {
        if (this.isVibrationSupported()) {
            navigator.vibrate(0);
        }
    }

    /**
     * Trigger audio beep
     */
    triggerAudio() {
        if (!this.audioContext) return;

        try {
            // Resume context if suspended
            if (this.audioContext.state === 'suspended') {
                this.audioContext.resume();
            }

            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);

            // Set frequency based on level
            oscillator.frequency.value = this.audioFrequencies[this.currentLevel];
            oscillator.type = 'sine';

            // Set volume (0.1 = 10% volume)
            gainNode.gain.value = 0.1;

            // Quick fade out
            gainNode.gain.exponentialRampToValueAtTime(
                0.001,
                this.audioContext.currentTime + 0.15
            );

            oscillator.start();
            oscillator.stop(this.audioContext.currentTime + 0.15);
        } catch (error) {
            console.warn('Audio playback error:', error);
        }
    }

    /**
     * Stop audio
     */
    stopAudio() {
        if (this.oscillator) {
            try {
                this.oscillator.stop();
            } catch (e) {
                // Ignore
            }
            this.oscillator = null;
        }
    }

    /**
     * Test vibration
     */
    testVibration() {
        if (this.isVibrationSupported()) {
            navigator.vibrate([100, 50, 100, 50, 100]);
        }
    }

    /**
     * Test audio
     */
    testAudio() {
        this.initAudio();

        if (!this.audioContext) return;

        const originalLevel = this.currentLevel;
        this.currentLevel = 2;
        this.triggerAudio();
        this.currentLevel = originalLevel;
    }

    /**
     * Get current alert status
     * @returns {Object}
     */
    getStatus() {
        const levelNames = ['inactive', 'low', 'medium', 'high', 'critical'];

        return {
            level: this.currentLevel,
            levelName: levelNames[this.currentLevel],
            vibrationEnabled: this.vibrationEnabled,
            audioEnabled: this.audioEnabled,
            vibrationSupported: this.isVibrationSupported()
        };
    }

    /**
     * Stop all alerts
     */
    stopAll() {
        if (this.alertInterval) {
            clearInterval(this.alertInterval);
            this.alertInterval = null;
        }

        this.stopVibration();
        this.stopAudio();
        this.currentLevel = 0;
    }

    /**
     * Dispose resources
     */
    dispose() {
        this.stopAll();

        if (this.audioContext) {
            this.audioContext.close().catch(() => {});
            this.audioContext = null;
        }
    }
}

// Export for use in other modules
window.AlertManager = AlertManager;
