/**
 * Threat Scorer
 * Calculates threat scores for tracked persons based on approach, proximity, and trajectory
 */
class ThreatScorer {
    constructor() {
        // Weights for different threat factors
        this.weights = {
            approach: 0.4,    // 40% - Approach velocity
            proximity: 0.3,   // 30% - Current proximity
            trajectory: 0.3   // 30% - Movement toward center
        };

        // Analysis window (number of frames to consider)
        this.analysisWindow = 10;
    }

    /**
     * Set threat weights
     * @param {Object} weights - { approach, proximity, trajectory }
     */
    setWeights(weights) {
        const total = weights.approach + weights.proximity + weights.trajectory;

        if (total > 0) {
            this.weights.approach = weights.approach / total;
            this.weights.proximity = weights.proximity / total;
            this.weights.trajectory = weights.trajectory / total;
        }
    }

    /**
     * Calculate threat score for a track
     * @param {Object} track - Track with history
     * @returns {number} Threat score between 0 and 1
     */
    calculateThreatScore(track) {
        if (!track || !track.history || track.history.length < 2) {
            return 0;
        }

        const approachScore = this.calculateApproachScore(track);
        const proximityScore = this.calculateProximityScore(track);
        const trajectoryScore = this.calculateTrajectoryScore(track);

        // Weighted combination
        const threatScore =
            (approachScore * this.weights.approach) +
            (proximityScore * this.weights.proximity) +
            (trajectoryScore * this.weights.trajectory);

        // Clamp to 0-1 range
        return Math.max(0, Math.min(1, threatScore));
    }

    /**
     * Calculate approach velocity score
     * Based on bounding box area growth rate
     * @param {Object} track
     * @returns {number} Score between 0 and 1
     */
    calculateApproachScore(track) {
        const history = track.history;
        const windowSize = Math.min(this.analysisWindow, history.length);

        if (windowSize < 2) return 0;

        // Get area samples over the window
        const startIndex = history.length - windowSize;
        const startArea = history[startIndex].area;
        const endArea = history[history.length - 1].area;

        // Calculate area growth rate
        const areaGrowth = endArea - startArea;

        // If receding (negative growth), score is 0
        if (areaGrowth <= 0) return 0;

        // Normalize growth rate
        // Walking toward: ~0.001-0.005 area growth per frame
        // Running toward: ~0.005-0.015 area growth per frame
        const growthRate = areaGrowth / windowSize;

        // Scale so walking = ~0.5, running = ~1.0
        const normalizedScore = Math.min(1, growthRate / 0.01);

        return normalizedScore;
    }

    /**
     * Calculate proximity score
     * Based on current bounding box height as percentage of frame
     * @param {Object} track
     * @returns {number} Score between 0 and 1
     */
    calculateProximityScore(track) {
        const current = track.history[track.history.length - 1];
        const height = current.bbox.height; // Already normalized 0-1

        // Scoring based on height percentage
        // <10% = 0 (far away)
        // 10-30% = linear 0-0.5
        // 30-50% = linear 0.5-1.0
        // >50% = 1.0 (very close)

        if (height < 0.1) {
            return 0;
        } else if (height < 0.3) {
            return ((height - 0.1) / 0.2) * 0.5;
        } else if (height < 0.5) {
            return 0.5 + ((height - 0.3) / 0.2) * 0.5;
        } else {
            return 1.0;
        }
    }

    /**
     * Calculate trajectory score
     * Based on whether movement points toward frame center
     * @param {Object} track
     * @returns {number} Score between 0 and 1
     */
    calculateTrajectoryScore(track) {
        const history = track.history;
        const windowSize = Math.min(this.analysisWindow, history.length);

        if (windowSize < 2) return 0;

        const startIndex = history.length - windowSize;
        const startCenter = history[startIndex].center;
        const endCenter = history[history.length - 1].center;

        // Frame center is (0.5, 0.5)
        const frameCenter = { x: 0.5, y: 0.5 };

        // Calculate distances to frame center
        const startDistance = this.distance(startCenter, frameCenter);
        const endDistance = this.distance(endCenter, frameCenter);

        // Calculate movement direction
        const movement = {
            x: endCenter.x - startCenter.x,
            y: endCenter.y - startCenter.y
        };

        const movementMagnitude = this.distance({ x: 0, y: 0 }, movement);

        // If not moving much, neutral score
        if (movementMagnitude < 0.01) return 0.3;

        // Calculate if moving toward center
        const closingDistance = startDistance - endDistance;

        // Normalize by movement magnitude
        const approachFactor = closingDistance / movementMagnitude;

        // Convert to 0-1 score
        // Moving directly toward center = 1.0
        // Moving laterally = 0.5
        // Moving away from center = 0
        const score = (approachFactor + 1) / 2;

        return Math.max(0, Math.min(1, score));
    }

    /**
     * Calculate Euclidean distance between two points
     * @param {Object} a - Point { x, y }
     * @param {Object} b - Point { x, y }
     * @returns {number}
     */
    distance(a, b) {
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        return Math.sqrt(dx * dx + dy * dy);
    }

    /**
     * Get threat level category
     * @param {number} score
     * @returns {string} 'safe', 'caution', 'warning', or 'danger'
     */
    getThreatLevel(score) {
        if (score < 0.4) return 'safe';
        if (score < 0.65) return 'caution';
        if (score < 0.8) return 'warning';
        return 'danger';
    }

    /**
     * Get color for threat level
     * @param {number} score
     * @returns {string} CSS color
     */
    getThreatColor(score) {
        if (score < 0.4) return '#22c55e';  // Green - safe
        if (score < 0.65) return '#eab308'; // Yellow - caution
        if (score < 0.8) return '#f97316';  // Orange - warning
        return '#dc2626';                    // Red - danger
    }

    /**
     * Get detailed threat analysis for a track
     * @param {Object} track
     * @returns {Object} Detailed analysis
     */
    getDetailedAnalysis(track) {
        return {
            totalScore: this.calculateThreatScore(track),
            components: {
                approach: this.calculateApproachScore(track),
                proximity: this.calculateProximityScore(track),
                trajectory: this.calculateTrajectoryScore(track)
            },
            weights: { ...this.weights },
            level: this.getThreatLevel(this.calculateThreatScore(track))
        };
    }
}

// Export for use in other modules
window.ThreatScorer = ThreatScorer;
