const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { getAds } = require('../utils/adManager');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('featured')
        .setDescription('View currently featured e-commerce partners and sponsor offers.'),

    async execute(interaction) {
        const ads = getAds();

        if (!ads || ads.length === 0) {
            const emptyEmbed = new EmbedBuilder()
                .setColor('#3498DB')
                .setTitle('⭐ Featured Partners & Sponsorships')
                .setDescription('There are currently no active featured sponsors.\n\nWant to promote your brand or server here? Join our support server and open a ticket!')
                .setFooter({ text: 'CopyCrafter AI • VIP Advertising' });

            return interaction.reply({ embeds: [emptyEmbed] });
        }

        const selectedAd = ads[Math.floor(Math.random() * ads.length)];

        const featuredEmbed = new EmbedBuilder()
            .setColor('#FFD700')
            .setTitle(`⭐ Featured Partner: ${selectedAd.title}`)
            .setDescription(selectedAd.description)
            .setImage(selectedAd.imageUrl)
            .setFooter({ text: 'CopyCrafter AI • Official Partner Program' })
            .setTimestamp();

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setLabel(selectedAd.buttonLabel || 'Visit Sponsor')
                .setURL(selectedAd.buttonUrl)
                .setStyle(ButtonStyle.Link)
        );

        await interaction.reply({ embeds: [featuredEmbed], components: [row] });
    }
};