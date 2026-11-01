const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('invite')
        .setDescription('Get the bot invite link to add to your server!'),

    async execute(interaction) {
        const embed = new EmbedBuilder()
            .setColor('#2ECC71')
            .setTitle('🚀 Invite CopyCrafter AI')
            .setDescription('Add CopyCrafter AI to your server and boost your e-commerce productivity!');

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setLabel('Invite Bot')
                .setStyle(ButtonStyle.Link)
                .setURL(`https://discord.com/api/oauth2/authorize?client_id=${interaction.client.user.id}&permissions=274877906944&scope=bot%20applications.commands`)
        );

        await interaction.reply({ embeds: [embed], components: [row] });
    }
};