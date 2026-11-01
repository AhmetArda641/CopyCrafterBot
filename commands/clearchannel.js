const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');

const configPath = path.join(__dirname, '../data/guildConfig.json');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('clearchannel')
        .setDescription('Remove channel restriction for AI commands (Admin Only)')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

    async execute(interaction) {
        const guildId = interaction.guildId;
        if (fs.existsSync(configPath)) {
            const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
            if (config[guildId]) {
                delete config[guildId];
                fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
            }
        }

        const embed = new EmbedBuilder()
            .setColor('#E74C3C')
            .setTitle('🔓 Channel Restriction Removed')
            .setDescription('AI commands can now be used in **ALL** channels across this server.')
            .setTimestamp();

        await interaction.reply({ embeds: [embed] });
    }
};