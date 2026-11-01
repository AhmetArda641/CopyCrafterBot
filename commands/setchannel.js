const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');

const configPath = path.join(__dirname, '../data/guildConfig.json');

function getGuildConfig() {
    if (!fs.existsSync(configPath)) return {};
    return JSON.parse(fs.readFileSync(configPath, 'utf8'));
}

function saveGuildConfig(data) {
    const dir = path.dirname(configPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(configPath, JSON.stringify(data, null, 2));
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName('setchannel')
        .setDescription('Restrict AI commands to a specific channel (Admin Only)')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
        .addChannelOption(option =>
            option.setName('channel')
                .setDescription('The channel where AI commands will be allowed')
                .setRequired(true)
        ),

    async execute(interaction) {
        const targetChannel = interaction.options.getChannel('channel');
        const guildId = interaction.guildId;

        const config = getGuildConfig();
        config[guildId] = targetChannel.id;
        saveGuildConfig(config);

        const embed = new EmbedBuilder()
            .setColor('#2ECC71')
            .setTitle('⚙️ AI Channel Updated')
            .setDescription(`AI commands can now ONLY be used in ${targetChannel}.`)
            .setTimestamp();

        await interaction.reply({ embeds: [embed] });
    }
};