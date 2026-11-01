const { getPremium } = require('./premium');
const userUsage = new Map();
const FREE_DAILY_LIMIT = 1;
const VOTER_DAILY_LIMIT = 6;

function checkUserUsage(userId) {
    const today = new Date().toDateString();
    const userData = userUsage.get(userId) || { date: today, count: 0, isVoter: false, bonusUses: 0 };
    if (userData.date !== today) {
        userData.date = today;
        userData.count = 0;
        userData.isVoter = false;
        userData.bonusUses = 0;
    }
    return userData;
}

function getUserDailyLimit(userId) {
    const userData = userUsage.get(userId);
    const premium = getPremium(userId);
    const baseLimit = premium
        ? premium.dailyLimit
        : (userData?.isVoter ? VOTER_DAILY_LIMIT : FREE_DAILY_LIMIT);
    return baseLimit + (userData?.bonusUses || 0);
}

function getRemainingUses(userId) {
    const userData = checkUserUsage(userId);
    return Math.max(0, getUserDailyLimit(userId) - userData.count);
}

function updateUserUsage(userId, isVoter = false) {
    const userData = checkUserUsage(userId);
    userData.count++;
    userData.isVoter = isVoter;
    userUsage.set(userId, userData);
    return userData;
}

async function checkUserVote(userId) {
    try {
        const TOPGG_TOKEN = process.env.TOPGG_TOKEN;
        const CLIENT_ID = process.env.CLIENT_ID;
        
        // Token'ın .env dosyasından gelip gelmediğini kontrol ediyoruz
        if (TOPGG_TOKEN) {
            const res = await fetch(`https://top.gg/api/bots/${CLIENT_ID}/check?userId=${userId}&_=${Date.now()}`, {
                headers: { 'Authorization': TOPGG_TOKEN },
                signal: AbortSignal.timeout(4000)
            }).catch(() => null);
            if (res && res.status === 200) {
                const data = await res.json().catch(() => ({}));
                if (data.voted === 1 || data.voted === true) return true;
            }
        }
        return false;
    } catch {
        return false;
    }
}

async function checkAndUpdateVoteStatus(userId) {
    const hasVoted = await checkUserVote(userId);
    const userData = checkUserUsage(userId);
    if (userData.isVoter !== hasVoter) {
        userData.isVoter = hasVoted;
        userUsage.set(userId, userData);
    }
    return hasVoted;
}

module.exports = {
    userUsage,
    checkUserUsage,
    getUserDailyLimit,
    getRemainingUses,
    updateUserUsage,
    checkUserVote,
    checkAndUpdateVoteStatus,
    FREE_DAILY_LIMIT,
    VOTER_DAILY_LIMIT
};