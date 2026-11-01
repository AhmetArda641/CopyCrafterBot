const fs = require('fs');
const path = require('path');
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

const adsPath = path.join(__dirname, '../data/ads.json');

function getAds() {
    if (!fs.existsSync(adsPath)) {
        const dir = path.dirname(adsPath);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(adsPath, JSON.stringify([]));
        return [];
    }
    return JSON.parse(fs.readFileSync(adsPath, 'utf8'));
}

function saveAds(ads) {
    fs.writeFileSync(adsPath, JSON.stringify(ads, null, 2));
}

function getRandomAdComponents() {
    const ads = getAds().filter(ad => ad.active);
    if (ads.length === 0) return null;

    const randomAd = ads[Math.floor(Math.random() * ads.length)];

    const adEmbed = new EmbedBuilder()
        .setColor('#2F3136')
        .setTitle(randomAd.title)
        .setDescription(randomAd.description)
        .setImage(randomAd.imageUrl)
        .setFooter({ text: '📢 Sponsored Content' });

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setLabel(randomAd.buttonLabel || 'Visit Sponsor')
            .setURL(randomAd.buttonUrl)
            .setStyle(ButtonStyle.Link)
    );

    return { embeds: [adEmbed], components: [row] };
}

module.exports = { getAds, saveAds, getRandomAdComponents };