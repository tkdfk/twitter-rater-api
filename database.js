// Twitter Profile Rater - Database Module (JSON File Based)
const fs = require('fs');
const path = require('path');

// Data file path
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, 'ratings.json');

// Load data from file
function loadData() {
    try {
        if (fs.existsSync(DATA_FILE)) {
            const content = fs.readFileSync(DATA_FILE, 'utf8');
            return JSON.parse(content);
        }
    } catch (error) {
        console.error('Error loading data:', error);
    }
    return { ratings: {} };
}

// Save data to file
function saveData(data) {
    try {
        fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
    } catch (error) {
        console.error('Error saving data:', error);
    }
}

// Add or update a rating
function submitRating(username, userId, rating) {
    const data = loadData();
    const userKey = username.toLowerCase();

    if (!data.ratings[userKey]) {
        data.ratings[userKey] = { votes: {} };
    }

    data.ratings[userKey].votes[userId] = {
        rating: rating,
        updatedAt: new Date().toISOString()
    };

    saveData(data);
    return true;
}

// Get community rating for a username
function getCommunityRating(username) {
    const data = loadData();
    const userKey = username.toLowerCase();
    const profile = data.ratings[userKey];

    if (!profile || Object.keys(profile.votes).length === 0) {
        return null;
    }

    const votes = Object.values(profile.votes);
    const totalVotes = votes.length;
    const sum = votes.reduce((acc, v) => acc + v.rating, 0);
    const average = Math.round((sum / totalVotes) * 10) / 10;

    // Calculate distribution
    const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    votes.forEach(v => {
        distribution[v.rating]++;
    });

    return {
        average: average,
        totalVotes: totalVotes,
        distribution: distribution
    };
}

// Get user's own rating for a profile
function getUserRating(username, userId) {
    const data = loadData();
    const userKey = username.toLowerCase();
    const profile = data.ratings[userKey];

    if (!profile || !profile.votes[userId]) {
        return null;
    }

    return profile.votes[userId].rating;
}

// Get global statistics
function getGlobalStats() {
    const data = loadData();
    const profiles = Object.keys(data.ratings);
    let totalRatings = 0;
    let ratingSum = 0;

    profiles.forEach(username => {
        const votes = Object.values(data.ratings[username].votes);
        totalRatings += votes.length;
        ratingSum += votes.reduce((acc, v) => acc + v.rating, 0);
    });

    return {
        total_profiles: profiles.length,
        total_ratings: totalRatings,
        global_average: totalRatings > 0 ? Math.round((ratingSum / totalRatings) * 10) / 10 : 0
    };
}

// Get top rated profiles
function getTopProfiles(limit = 10) {
    const data = loadData();
    const profiles = [];

    Object.keys(data.ratings).forEach(username => {
        const stats = getCommunityRating(username);
        if (stats && stats.totalVotes >= 3) {
            profiles.push({
                username: username,
                average: stats.average,
                total_votes: stats.totalVotes
            });
        }
    });

    return profiles
        .sort((a, b) => b.average - a.average || b.total_votes - a.total_votes)
        .slice(0, limit);
}

module.exports = {
    submitRating,
    getCommunityRating,
    getUserRating,
    getGlobalStats,
    getTopProfiles
};
