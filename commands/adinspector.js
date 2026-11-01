const { SlashCommandBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, EmbedBuilder } = require('discord.js');
const { generateContentWithRetry } = require('../utils/aiEngine');
const { checkAndUpdateVoteStatus, updateUserUsage, getRemainingUses, getUserDailyLimit } = require('../utils/voteChecker');
const { getRandomAdComponents } = require('../utils/adManager');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('adinspector')
        .setDescription('Analyze and improve your existing ad copy.'),

    async execute(interaction) {
        const modal = new ModalBuilder()
            .setCustomId('adInspectorModal')
            .setTitle('🚨 AI Ad Copy Inspector');

        const adCopyInput = new TextInputBuilder()
            .setCustomId('adcopy')
            .setLabel("Paste Your Current Ad Copy Here")
            .setStyle(TextInputStyle.Paragraph)
            .setRequired(true);

        const languageInput = new TextInputBuilder()
            .setCustomId('language')
            .setLabel("Output Language")
            .setStyle(TextInputStyle.Short)
            .setValue('English')
            .setRequired(true);

        modal.addComponents(
            new ActionRowBuilder().addComponents(adCopyInput),
            new ActionRowBuilder().addComponents(languageInput)
        );

        await interaction.showModal(modal);
    },

    async handleModal(interaction) {
        await interaction.deferReply();

        try {
            const { user } = interaction;
            const adCopy = interaction.fields.getTextInputValue('adcopy');
            const language = interaction.fields.getTextInputValue('language') || 'English';

            const hasVoted = await checkAndUpdateVoteStatus(user.id);
            const userData = updateUserUsage(user.id, hasVoted);
            const remainingUses = getRemainingUses(user.id);
            const dailyLimit = getUserDailyLimit(user.id);

            const systemPrompt = `You are an expert performance ad auditor. Output clean text in ${language}. Do NOT use Markdown tables or '##' headers. Use bold headers (**Header**) and bullet points (•).`;
            const userPrompt = `Audit the following ad copy in ${language}:
"${adCopy}"

Provide:
• **Copy Score** (Out of 10)
• **Weaknesses & Red Flags**
• **High-Converting Optimized Revision**`;

            const aiResponseText = await generateContentWithRetry(systemPrompt, userPrompt, 3);

            const embed = new EmbedBuilder()
                .setColor('#FF9800')
                .setTitle(`🚨 Ad Audit & Optimization Complete! (${language})`)
                .setDescription(aiResponseText.substring(0, 3800))
                .setFooter({ text: `CopyCrafter AI • ${remainingUses}/${dailyLimit} left today` })
                .setTimestamp();

            const embeds = [embed];
            let components = [];

            const adData = getRandomAdComponents();
            if (adData) {
                embeds.push(adData.embeds[0]);
                components = adData.components;
            }

            await interaction.editReply({ embeds, components });
        } catch (error) {
            console.error('AdInspector Command Error:', error);
            await interaction.editReply('❌ An error occurred while analyzing ad copy.').catch(() => {});
        }
    }
};