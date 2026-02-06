// Twitter Profile Rater - API Server
const express = require('express');
const cors = require('cors');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get('/', (req, res) => {
    res.json({
        status: 'ok',
        service: 'Twitter Profile Rater API',
        version: '1.0.0'
    });
});

// Get community rating for a profile
app.get('/api/rating/:username', (req, res) => {
    try {
        const { username } = req.params;
        const userId = req.query.userId;

        const communityRating = db.getCommunityRating(username);
        const userRating = userId ? db.getUserRating(username, userId) : null;

        res.json({
            success: true,
            username: username.toLowerCase(),
            community: communityRating,
            userRating: userRating
        });
    } catch (error) {
        console.error('Error getting rating:', error);
        res.status(500).json({ success: false, error: 'Internal server error' });
    }
});

// Submit a rating
app.post('/api/rating', (req, res) => {
    try {
        const { username, userId, rating } = req.body;

        // Validation
        if (!username || !userId || !rating) {
            return res.status(400).json({
                success: false,
                error: 'Missing required fields: username, userId, rating'
            });
        }

        if (rating < 1 || rating > 5 || !Number.isInteger(rating)) {
            return res.status(400).json({
                success: false,
                error: 'Rating must be an integer between 1 and 5'
            });
        }

        // Submit rating
        db.submitRating(username, userId, rating);

        // Return updated community rating
        const communityRating = db.getCommunityRating(username);

        res.json({
            success: true,
            message: 'Rating submitted successfully',
            username: username.toLowerCase(),
            community: communityRating
        });
    } catch (error) {
        console.error('Error submitting rating:', error);
        res.status(500).json({ success: false, error: 'Internal server error' });
    }
});

// Get global statistics
app.get('/api/stats', (req, res) => {
    try {
        const stats = db.getGlobalStats();
        const topProfiles = db.getTopProfiles(10);

        res.json({
            success: true,
            stats: stats,
            topProfiles: topProfiles
        });
    } catch (error) {
        console.error('Error getting stats:', error);
        res.status(500).json({ success: false, error: 'Internal server error' });
    }
});

// Get multiple ratings at once (batch)
app.post('/api/ratings/batch', (req, res) => {
    try {
        const { usernames, userId } = req.body;

        if (!Array.isArray(usernames) || usernames.length === 0) {
            return res.status(400).json({
                success: false,
                error: 'usernames must be a non-empty array'
            });
        }

        // Limit batch size
        const limitedUsernames = usernames.slice(0, 50);

        const ratings = {};
        limitedUsernames.forEach(username => {
            const community = db.getCommunityRating(username);
            const userRating = userId ? db.getUserRating(username, userId) : null;
            ratings[username.toLowerCase()] = {
                community: community,
                userRating: userRating
            };
        });

        res.json({
            success: true,
            ratings: ratings
        });
    } catch (error) {
        console.error('Error getting batch ratings:', error);
        res.status(500).json({ success: false, error: 'Internal server error' });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Twitter Profile Rater API running on port ${PORT}`);
    console.log(`📊 Endpoints:`);
    console.log(`   GET  /api/rating/:username - Get community rating`);
    console.log(`   POST /api/rating - Submit a rating`);
    console.log(`   GET  /api/stats - Get global statistics`);
});
