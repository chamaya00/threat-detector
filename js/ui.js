/**
 * UI Manager
 * Handles all user interface updates and interactions
 */
class UIManager {
    constructor() {
        // Canvas and context
        this.canvas = null;
        this.ctx = null;
        this.video = null;

        // Display settings
        this.showBoxes = true;
        this.showScores = true;
        this.showTrajectories = true;

        // Element references
        this.elements = {};

        // Settings values
        this.settings = {
            confidenceThreshold: 0.5,
            alertThreshold: 0.5,
            approachWeight: 40,
            proximityWeight: 30,
            trajectoryWeight: 30
        };

        // Callbacks
        this.onSettingsChange = null;
    }

    /**
     * Initialize UI manager
     */
    init() {
        this.cacheElements();
        this.setupCanvas();
        this.setupEventListeners();
        this.loadSettings();
    }

    /**
     * Cache DOM element references
     */
    cacheElements() {
        this.elements = {
            // Loading
            loadingScreen: document.getElementById('loading-screen'),
            loadingStatus: document.getElementById('loading-status'),

            // Main
            mainContainer: document.getElementById('main-container'),
            video: document.getElementById('video'),
            canvas: document.getElementById('overlay-canvas'),

            // Camera UI
            permissionPrompt: document.getElementById('permission-prompt'),
            requestCameraBtn: document.getElementById('request-camera-btn'),
            errorMessage: document.getElementById('error-message'),
            errorText: document.getElementById('error-text'),
            retryBtn: document.getElementById('retry-btn'),

            // Header buttons
            settingsBtn: document.getElementById('settings-btn'),
            flipCameraBtn: document.getElementById('flip-camera-btn'),

            // Status bar
            fpsValue: document.getElementById('fps-value'),
            personCount: document.getElementById('person-count'),
            inferenceTime: document.getElementById('inference-time'),
            alertStatus: document.getElementById('alert-status'),
            alertText: document.getElementById('alert-text'),

            // Settings panel
            settingsPanel: document.getElementById('settings-panel'),
            settingsOverlay: document.getElementById('settings-overlay'),
            closeSettingsBtn: document.getElementById('close-settings-btn'),

            // Settings inputs
            confidenceThreshold: document.getElementById('confidence-threshold'),
            confidenceValue: document.getElementById('confidence-value'),
            alertThreshold: document.getElementById('alert-threshold'),
            alertThresholdValue: document.getElementById('alert-threshold-value'),
            approachWeight: document.getElementById('approach-weight'),
            approachWeightValue: document.getElementById('approach-weight-value'),
            proximityWeight: document.getElementById('proximity-weight'),
            proximityWeightValue: document.getElementById('proximity-weight-value'),
            trajectoryWeight: document.getElementById('trajectory-weight'),
            trajectoryWeightValue: document.getElementById('trajectory-weight-value'),

            // Toggle settings
            showBoxes: document.getElementById('show-boxes'),
            showScores: document.getElementById('show-scores'),
            showTrajectories: document.getElementById('show-trajectories'),
            enableVibration: document.getElementById('enable-vibration'),
            enableAudio: document.getElementById('enable-audio'),
            testVibrationBtn: document.getElementById('test-vibration-btn'),

            // Performance stats
            avgFps: document.getElementById('avg-fps'),
            avgInference: document.getElementById('avg-inference'),
            trackedIds: document.getElementById('tracked-ids'),
            resolution: document.getElementById('resolution')
        };

        this.video = this.elements.video;
        this.canvas = this.elements.canvas;
    }

    /**
     * Setup canvas for overlay drawing
     */
    setupCanvas() {
        if (!this.canvas) return;

        this.ctx = this.canvas.getContext('2d');

        // Setup resize observer
        const resizeObserver = new ResizeObserver(() => {
            this.resizeCanvas();
        });

        resizeObserver.observe(this.canvas.parentElement);
    }

    /**
     * Resize canvas to match video dimensions
     */
    resizeCanvas() {
        if (!this.canvas || !this.video) return;

        const container = this.canvas.parentElement;
        this.canvas.width = container.clientWidth;
        this.canvas.height = container.clientHeight;
    }

    /**
     * Setup event listeners
     */
    setupEventListeners() {
        // Settings panel toggle
        this.elements.settingsBtn?.addEventListener('click', () => this.openSettings());
        this.elements.closeSettingsBtn?.addEventListener('click', () => this.closeSettings());
        this.elements.settingsOverlay?.addEventListener('click', () => this.closeSettings());

        // Slider inputs
        this.setupSlider('confidenceThreshold', 'confidenceValue', val => val.toFixed(2));
        this.setupSlider('alertThreshold', 'alertThresholdValue', val => val.toFixed(2));
        this.setupSlider('approachWeight', 'approachWeightValue', val => `${val}%`);
        this.setupSlider('proximityWeight', 'proximityWeightValue', val => `${val}%`);
        this.setupSlider('trajectoryWeight', 'trajectoryWeightValue', val => `${val}%`);

        // Toggle inputs
        this.elements.showBoxes?.addEventListener('change', (e) => {
            this.showBoxes = e.target.checked;
            this.saveSettings();
        });

        this.elements.showScores?.addEventListener('change', (e) => {
            this.showScores = e.target.checked;
            this.saveSettings();
        });

        this.elements.showTrajectories?.addEventListener('change', (e) => {
            this.showTrajectories = e.target.checked;
            this.saveSettings();
        });

        this.elements.enableVibration?.addEventListener('change', (e) => {
            this.triggerSettingsChange('vibrationEnabled', e.target.checked);
            this.saveSettings();
        });

        this.elements.enableAudio?.addEventListener('change', (e) => {
            this.triggerSettingsChange('audioEnabled', e.target.checked);
            this.saveSettings();
        });
    }

    /**
     * Setup slider with value display
     */
    setupSlider(inputId, valueId, formatter) {
        const input = this.elements[inputId];
        const valueDisplay = this.elements[valueId];

        if (!input || !valueDisplay) return;

        input.addEventListener('input', (e) => {
            const value = parseFloat(e.target.value);
            valueDisplay.textContent = formatter(value);
            this.settings[inputId] = value;
            this.triggerSettingsChange(inputId, value);
        });

        input.addEventListener('change', () => {
            this.saveSettings();
        });
    }

    /**
     * Trigger settings change callback
     */
    triggerSettingsChange(key, value) {
        if (this.onSettingsChange) {
            this.onSettingsChange(key, value);
        }
    }

    /**
     * Open settings panel
     */
    openSettings() {
        this.elements.settingsPanel?.classList.add('visible');
        this.elements.settingsOverlay?.classList.remove('hidden');
        this.elements.settingsOverlay?.classList.add('visible');
    }

    /**
     * Close settings panel
     */
    closeSettings() {
        this.elements.settingsPanel?.classList.remove('visible');
        this.elements.settingsOverlay?.classList.add('hidden');
        this.elements.settingsOverlay?.classList.remove('visible');
    }

    /**
     * Show loading screen
     * @param {string} message
     */
    showLoading(message) {
        this.elements.loadingScreen?.classList.remove('hidden');
        if (this.elements.loadingStatus) {
            this.elements.loadingStatus.textContent = message;
        }
    }

    /**
     * Hide loading screen
     */
    hideLoading() {
        this.elements.loadingScreen?.classList.add('hidden');
        this.elements.mainContainer?.classList.remove('hidden');
    }

    /**
     * Update loading status
     * @param {string} message
     */
    updateLoadingStatus(message) {
        if (this.elements.loadingStatus) {
            this.elements.loadingStatus.textContent = message;
        }
    }

    /**
     * Show permission prompt
     */
    showPermissionPrompt() {
        this.elements.permissionPrompt?.classList.remove('hidden');
        this.elements.errorMessage?.classList.add('hidden');
    }

    /**
     * Hide permission prompt
     */
    hidePermissionPrompt() {
        this.elements.permissionPrompt?.classList.add('hidden');
    }

    /**
     * Show error message
     * @param {string} message
     */
    showError(message) {
        this.elements.permissionPrompt?.classList.add('hidden');
        this.elements.errorMessage?.classList.remove('hidden');
        if (this.elements.errorText) {
            this.elements.errorText.textContent = message;
        }
    }

    /**
     * Hide error message
     */
    hideError() {
        this.elements.errorMessage?.classList.add('hidden');
    }

    /**
     * Update status bar
     * @param {Object} stats
     */
    updateStatus(stats) {
        if (stats.fps !== undefined && this.elements.fpsValue) {
            this.elements.fpsValue.textContent = stats.fps;
        }

        if (stats.personCount !== undefined && this.elements.personCount) {
            this.elements.personCount.textContent = stats.personCount;
        }

        if (stats.inferenceTime !== undefined && this.elements.inferenceTime) {
            this.elements.inferenceTime.textContent = `${stats.inferenceTime}ms`;
        }
    }

    /**
     * Update alert status display
     * @param {number} level - 0-4
     * @param {number} threatScore
     */
    updateAlertStatus(level, threatScore) {
        const alertStatus = this.elements.alertStatus;
        const alertText = this.elements.alertText;

        if (!alertStatus || !alertText) return;

        // Remove existing classes
        alertStatus.classList.remove('warning', 'danger');

        const statusText = ['Ready', 'Low', 'Medium', 'High', 'Critical'];

        if (level === 0) {
            alertText.textContent = statusText[0];
        } else {
            alertText.textContent = `${statusText[level]} (${(threatScore * 100).toFixed(0)}%)`;

            if (level >= 3) {
                alertStatus.classList.add('danger');
            } else if (level >= 1) {
                alertStatus.classList.add('warning');
            }
        }
    }

    /**
     * Update performance stats in settings
     * @param {Object} stats
     */
    updatePerformanceStats(stats) {
        if (stats.avgFps !== undefined && this.elements.avgFps) {
            this.elements.avgFps.textContent = stats.avgFps;
        }

        if (stats.avgInference !== undefined && this.elements.avgInference) {
            this.elements.avgInference.textContent = `${stats.avgInference}ms`;
        }

        if (stats.trackedIds !== undefined && this.elements.trackedIds) {
            this.elements.trackedIds.textContent = stats.trackedIds;
        }

        if (stats.resolution !== undefined && this.elements.resolution) {
            this.elements.resolution.textContent = stats.resolution;
        }
    }

    /**
     * Draw overlays on canvas
     * @param {Array} tracks - Tracked persons
     * @param {ThreatScorer} threatScorer
     */
    drawOverlays(tracks, threatScorer) {
        if (!this.ctx || !this.canvas) return;

        // Clear canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        if (!tracks || tracks.length === 0) return;

        for (const track of tracks) {
            if (track.history.length === 0) continue;

            const current = track.history[track.history.length - 1];
            const threatScore = track.threatScore;
            const color = threatScorer.getThreatColor(threatScore);

            // Scale coordinates to canvas
            const x = current.bbox.x * this.canvas.width;
            const y = current.bbox.y * this.canvas.height;
            const width = current.bbox.width * this.canvas.width;
            const height = current.bbox.height * this.canvas.height;

            // Draw trajectory
            if (this.showTrajectories && track.history.length > 1) {
                this.drawTrajectory(track, color);
            }

            // Draw bounding box
            if (this.showBoxes) {
                this.drawBoundingBox(x, y, width, height, color);
            }

            // Draw label
            if (this.showScores) {
                this.drawLabel(x, y, track.id, threatScore, color);
            }
        }
    }

    /**
     * Draw bounding box
     */
    drawBoundingBox(x, y, width, height, color) {
        this.ctx.strokeStyle = color;
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(x, y, width, height);

        // Draw corner accents
        const cornerLength = 15;
        this.ctx.lineWidth = 3;

        // Top-left
        this.ctx.beginPath();
        this.ctx.moveTo(x, y + cornerLength);
        this.ctx.lineTo(x, y);
        this.ctx.lineTo(x + cornerLength, y);
        this.ctx.stroke();

        // Top-right
        this.ctx.beginPath();
        this.ctx.moveTo(x + width - cornerLength, y);
        this.ctx.lineTo(x + width, y);
        this.ctx.lineTo(x + width, y + cornerLength);
        this.ctx.stroke();

        // Bottom-left
        this.ctx.beginPath();
        this.ctx.moveTo(x, y + height - cornerLength);
        this.ctx.lineTo(x, y + height);
        this.ctx.lineTo(x + cornerLength, y + height);
        this.ctx.stroke();

        // Bottom-right
        this.ctx.beginPath();
        this.ctx.moveTo(x + width - cornerLength, y + height);
        this.ctx.lineTo(x + width, y + height);
        this.ctx.lineTo(x + width, y + height - cornerLength);
        this.ctx.stroke();
    }

    /**
     * Draw label with ID and threat score
     */
    drawLabel(x, y, id, threatScore, color) {
        const padding = 4;
        const fontSize = 14;
        const text = `ID: ${id}  ⚠ ${(threatScore * 100).toFixed(0)}%`;

        this.ctx.font = `bold ${fontSize}px -apple-system, sans-serif`;
        const textWidth = this.ctx.measureText(text).width;

        // Background
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.fillRect(x, y - fontSize - padding * 2, textWidth + padding * 2, fontSize + padding * 2);

        // Text
        this.ctx.fillStyle = color;
        this.ctx.fillText(text, x + padding, y - padding - 2);
    }

    /**
     * Draw trajectory line
     */
    drawTrajectory(track, color) {
        if (track.history.length < 2) return;

        this.ctx.strokeStyle = color;
        this.ctx.lineWidth = 2;
        this.ctx.setLineDash([5, 5]);
        this.ctx.globalAlpha = 0.6;

        this.ctx.beginPath();

        for (let i = 0; i < track.history.length; i++) {
            const pos = track.history[i];
            const x = pos.center.x * this.canvas.width;
            const y = pos.center.y * this.canvas.height;

            if (i === 0) {
                this.ctx.moveTo(x, y);
            } else {
                this.ctx.lineTo(x, y);
            }
        }

        this.ctx.stroke();
        this.ctx.setLineDash([]);
        this.ctx.globalAlpha = 1;
    }

    /**
     * Save settings to localStorage
     */
    saveSettings() {
        const settings = {
            confidenceThreshold: parseFloat(this.elements.confidenceThreshold?.value || 0.5),
            alertThreshold: parseFloat(this.elements.alertThreshold?.value || 0.5),
            approachWeight: parseInt(this.elements.approachWeight?.value || 40),
            proximityWeight: parseInt(this.elements.proximityWeight?.value || 30),
            trajectoryWeight: parseInt(this.elements.trajectoryWeight?.value || 30),
            showBoxes: this.elements.showBoxes?.checked ?? true,
            showScores: this.elements.showScores?.checked ?? true,
            showTrajectories: this.elements.showTrajectories?.checked ?? true,
            enableVibration: this.elements.enableVibration?.checked ?? true,
            enableAudio: this.elements.enableAudio?.checked ?? false
        };

        try {
            localStorage.setItem('threatDetectorSettings', JSON.stringify(settings));
        } catch (e) {
            console.warn('Failed to save settings:', e);
        }
    }

    /**
     * Load settings from localStorage
     */
    loadSettings() {
        try {
            const saved = localStorage.getItem('threatDetectorSettings');
            if (!saved) return;

            const settings = JSON.parse(saved);

            // Apply to UI elements
            if (this.elements.confidenceThreshold && settings.confidenceThreshold !== undefined) {
                this.elements.confidenceThreshold.value = settings.confidenceThreshold;
                this.elements.confidenceValue.textContent = settings.confidenceThreshold.toFixed(2);
            }

            if (this.elements.alertThreshold && settings.alertThreshold !== undefined) {
                this.elements.alertThreshold.value = settings.alertThreshold;
                this.elements.alertThresholdValue.textContent = settings.alertThreshold.toFixed(2);
            }

            if (this.elements.approachWeight && settings.approachWeight !== undefined) {
                this.elements.approachWeight.value = settings.approachWeight;
                this.elements.approachWeightValue.textContent = `${settings.approachWeight}%`;
            }

            if (this.elements.proximityWeight && settings.proximityWeight !== undefined) {
                this.elements.proximityWeight.value = settings.proximityWeight;
                this.elements.proximityWeightValue.textContent = `${settings.proximityWeight}%`;
            }

            if (this.elements.trajectoryWeight && settings.trajectoryWeight !== undefined) {
                this.elements.trajectoryWeight.value = settings.trajectoryWeight;
                this.elements.trajectoryWeightValue.textContent = `${settings.trajectoryWeight}%`;
            }

            if (this.elements.showBoxes) {
                this.elements.showBoxes.checked = settings.showBoxes ?? true;
                this.showBoxes = settings.showBoxes ?? true;
            }

            if (this.elements.showScores) {
                this.elements.showScores.checked = settings.showScores ?? true;
                this.showScores = settings.showScores ?? true;
            }

            if (this.elements.showTrajectories) {
                this.elements.showTrajectories.checked = settings.showTrajectories ?? true;
                this.showTrajectories = settings.showTrajectories ?? true;
            }

            if (this.elements.enableVibration) {
                this.elements.enableVibration.checked = settings.enableVibration ?? true;
            }

            if (this.elements.enableAudio) {
                this.elements.enableAudio.checked = settings.enableAudio ?? false;
            }

            this.settings = { ...this.settings, ...settings };
        } catch (e) {
            console.warn('Failed to load settings:', e);
        }
    }

    /**
     * Get current settings
     * @returns {Object}
     */
    getSettings() {
        return {
            confidenceThreshold: parseFloat(this.elements.confidenceThreshold?.value || 0.5),
            alertThreshold: parseFloat(this.elements.alertThreshold?.value || 0.5),
            approachWeight: parseInt(this.elements.approachWeight?.value || 40),
            proximityWeight: parseInt(this.elements.proximityWeight?.value || 30),
            trajectoryWeight: parseInt(this.elements.trajectoryWeight?.value || 30),
            showBoxes: this.showBoxes,
            showScores: this.showScores,
            showTrajectories: this.showTrajectories,
            enableVibration: this.elements.enableVibration?.checked ?? true,
            enableAudio: this.elements.enableAudio?.checked ?? false
        };
    }
}

// Export for use in other modules
window.UIManager = UIManager;
