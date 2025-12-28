/**
 * Person Tracker
 * Tracks detected persons across frames and maintains identity
 */
class PersonTracker {
    constructor() {
        this.tracks = new Map(); // Map of track ID to track data
        this.nextId = 1;
        this.maxHistoryLength = 30; // Keep last 30 positions
        this.maxMissedFrames = 10; // Remove track after 10 missed frames
        this.iouThreshold = 0.3; // Minimum IoU for matching
        this.distanceThreshold = 0.2; // Maximum center distance for matching (normalized)
    }

    /**
     * Update tracks with new detections
     * @param {Array} detections - Array of detected persons
     * @returns {Array} Updated tracks with IDs
     */
    update(detections) {
        if (!detections || detections.length === 0) {
            // Increment missed frames for all tracks
            this.incrementMissedFrames();
            this.removeStaleTrack();
            return Array.from(this.tracks.values());
        }

        // Match detections to existing tracks
        const matches = this.matchDetections(detections);

        // Update matched tracks
        for (const { trackId, detection } of matches.matched) {
            this.updateTrack(trackId, detection);
        }

        // Create new tracks for unmatched detections
        for (const detection of matches.unmatched) {
            this.createTrack(detection);
        }

        // Increment missed frames for unmatched tracks
        for (const trackId of matches.unmatchedTracks) {
            const track = this.tracks.get(trackId);
            if (track) {
                track.missedFrames++;
            }
        }

        // Remove stale tracks
        this.removeStaleTrack();

        return Array.from(this.tracks.values());
    }

    /**
     * Match detections to existing tracks
     * @param {Array} detections
     * @returns {Object} { matched, unmatched, unmatchedTracks }
     */
    matchDetections(detections) {
        const matched = [];
        const unmatched = [...detections];
        const unmatchedTracks = new Set(this.tracks.keys());

        // Calculate cost matrix (IoU + distance)
        const trackList = Array.from(this.tracks.values());

        for (const track of trackList) {
            let bestMatch = null;
            let bestScore = 0;
            let bestIndex = -1;

            for (let i = 0; i < unmatched.length; i++) {
                const detection = unmatched[i];
                const score = this.calculateMatchScore(track, detection);

                if (score > bestScore) {
                    bestScore = score;
                    bestMatch = detection;
                    bestIndex = i;
                }
            }

            // Check if match is good enough
            if (bestMatch && bestScore > 0.3) {
                matched.push({ trackId: track.id, detection: bestMatch });
                unmatched.splice(bestIndex, 1);
                unmatchedTracks.delete(track.id);
            }
        }

        return { matched, unmatched, unmatchedTracks };
    }

    /**
     * Calculate match score between track and detection
     * @param {Object} track
     * @param {Object} detection
     * @returns {number} Score between 0 and 1
     */
    calculateMatchScore(track, detection) {
        const lastPosition = track.history[track.history.length - 1];

        // Calculate IoU
        const iou = this.calculateIoU(lastPosition.bbox, detection.bbox);

        // Calculate center distance
        const distance = this.calculateCenterDistance(lastPosition.center, detection.center);
        const distanceScore = Math.max(0, 1 - distance / this.distanceThreshold);

        // Combine scores (prefer IoU but use distance as fallback)
        return iou > 0 ? (iou * 0.7 + distanceScore * 0.3) : distanceScore * 0.5;
    }

    /**
     * Calculate Intersection over Union
     * @param {Object} boxA
     * @param {Object} boxB
     * @returns {number} IoU value
     */
    calculateIoU(boxA, boxB) {
        const xA = Math.max(boxA.x, boxB.x);
        const yA = Math.max(boxA.y, boxB.y);
        const xB = Math.min(boxA.x + boxA.width, boxB.x + boxB.width);
        const yB = Math.min(boxA.y + boxA.height, boxB.y + boxB.height);

        const intersection = Math.max(0, xB - xA) * Math.max(0, yB - yA);

        const areaA = boxA.width * boxA.height;
        const areaB = boxB.width * boxB.height;
        const union = areaA + areaB - intersection;

        return union > 0 ? intersection / union : 0;
    }

    /**
     * Calculate distance between two center points
     * @param {Object} centerA
     * @param {Object} centerB
     * @returns {number} Euclidean distance
     */
    calculateCenterDistance(centerA, centerB) {
        const dx = centerA.x - centerB.x;
        const dy = centerA.y - centerB.y;
        return Math.sqrt(dx * dx + dy * dy);
    }

    /**
     * Create a new track
     * @param {Object} detection
     * @returns {Object} New track
     */
    createTrack(detection) {
        const track = {
            id: this.nextId++,
            history: [{
                bbox: detection.bbox,
                center: detection.center,
                area: detection.area,
                confidence: detection.confidence,
                timestamp: Date.now()
            }],
            missedFrames: 0,
            createdAt: Date.now(),
            threatScore: 0
        };

        this.tracks.set(track.id, track);
        return track;
    }

    /**
     * Update an existing track
     * @param {number} trackId
     * @param {Object} detection
     */
    updateTrack(trackId, detection) {
        const track = this.tracks.get(trackId);
        if (!track) return;

        // Add new position to history
        track.history.push({
            bbox: detection.bbox,
            center: detection.center,
            area: detection.area,
            confidence: detection.confidence,
            timestamp: Date.now()
        });

        // Trim history if too long
        if (track.history.length > this.maxHistoryLength) {
            track.history.shift();
        }

        // Reset missed frames
        track.missedFrames = 0;
    }

    /**
     * Increment missed frames for all tracks
     */
    incrementMissedFrames() {
        for (const track of this.tracks.values()) {
            track.missedFrames++;
        }
    }

    /**
     * Remove tracks that haven't been updated
     */
    removeStaleTrack() {
        for (const [id, track] of this.tracks) {
            if (track.missedFrames >= this.maxMissedFrames) {
                this.tracks.delete(id);
            }
        }
    }

    /**
     * Get all active tracks
     * @returns {Array}
     */
    getTracks() {
        return Array.from(this.tracks.values());
    }

    /**
     * Get track by ID
     * @param {number} id
     * @returns {Object|null}
     */
    getTrack(id) {
        return this.tracks.get(id) || null;
    }

    /**
     * Get number of active tracks
     * @returns {number}
     */
    getTrackCount() {
        return this.tracks.size;
    }

    /**
     * Clear all tracks
     */
    clear() {
        this.tracks.clear();
        this.nextId = 1;
    }

    /**
     * Get track with highest threat score
     * @returns {Object|null}
     */
    getHighestThreatTrack() {
        let highestThreat = null;
        let highestScore = 0;

        for (const track of this.tracks.values()) {
            if (track.threatScore > highestScore) {
                highestScore = track.threatScore;
                highestThreat = track;
            }
        }

        return highestThreat;
    }
}

// Export for use in other modules
window.PersonTracker = PersonTracker;
