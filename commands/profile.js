const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { getRemainingUses, getUserDailyLimit, checkAndUpdateVoteStatus, userUsage } = require('../utils/voteChecker');
const { getPremium } = require('../utils/premium');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('profile')
        .setDescription('View your CopyCrafter AI usage stats, daily limit, and voter status.'),

    async execute(interaction) {
        // Discord'un 3 saniyelik zaman aşımına düşmemesi için anında yanıtı defer ediyoruz
        await interaction.deferReply();

        try {
            const { user } = interaction;
            const hasVoted = await checkAndUpdateVoteStatus(user.id);
            const premium = getPremium(user.id);
            const userData = userUsage.get(user.id) || { count: 0, totalUses: 0 };
            const remaining = getRemainingUses(user.id);
            const dailyLimit = getUserDailyLimit(user.id);
            const totalGenerations = userData.totalUses || userData.count || 0;

            // 9999 ve üzeri = sınırsız (Enterprise)
            const unlimited = dailyLimit >= 9999;
            const creditsText = unlimited
                ? '`Unlimited` uses today'
                : `\`${remaining} / ${dailyLimit}\` remaining today`;

            // Premium varsa onu göster, yoksa voter durumunu
            let statusField;
            if (premium) {
                const expiryText = premium.expiresAt
                    ? `Expires <t:${Math.floor(premium.expiresAt / 1000)}:R> (<t:${Math.floor(premium.expiresAt / 1000)}:f>)`
                    : 'Never expires';
                statusField = { name: '💎 Premium', value: `\`${premium.tier.toUpperCase()}\`\n${expiryText}`, inline: true };
            } else {
                statusField = {
                    name: '⭐ Voter Status',
                    value: hasVoted ? '`ACTIVE` (6 Uses/Day)' : '`INACTIVE` (1 Use/Day)',
                    inline: true
                };
            }

            const profileEmbed = new EmbedBuilder()
                .setColor(premium ? '#F1C40F' : '#3498DB')
                .setTitle(`👤 ${user.username}'s AI Profile`)
                .setThumbnail(user.displayAvatarURL())
                .addFields(
                    { name: '⚡ Daily Credits', value: creditsText, inline: true },
                    statusField,
                    { name: '📊 Total Generations', value: `\`${totalGenerations}\` lifetime outputs`, inline: false }
                )
                .setFooter({ text: premium ? 'Thank you for supporting CopyCrafter AI!' : 'Use /vote to upgrade your daily credits!' })
                .setTimestamp();

            await interaction.editReply({ embeds: [profileEmbed] });
        } catch (error) {
            console.error('Profile Command Error:', error);
            await interaction.editReply('❌ An error occurred while fetching your profile. Please try again.').catch(() => {});
        }
    }
};