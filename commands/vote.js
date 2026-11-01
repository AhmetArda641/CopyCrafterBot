const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('vote')
        .setDescription('Vote for the bot to get 6 daily credits'),

    async execute(interaction) {
        const voteEmbed = new EmbedBuilder()
            .setColor('#FFD700')
            .setTitle('⭐ Vote for CopyCrafter AI')
            .setDescription('Voting unlocks **6 daily generations** instead of 1!')
            .addFields(
                { name: '🎁 Benefits', value: '• **6 Daily Uses** (Up from 1)\n• Priority AI Processing\n• Support the Bot' }
            );

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setLabel('Vote on Top.gg')
                .setStyle(ButtonStyle.Link)
                .setURL(`https://top.gg/bot/${interaction.client.user.id}/vote`)
        );

        await interaction.reply({ embeds: [voteEmbed], components: [row] });
    }
};