const { SlashCommandBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, EmbedBuilder } = require('discord.js');
const { generateContentWithRetry } = require('../utils/aiEngine');
const { checkAndUpdateVoteStatus, updateUserUsage, getRemainingUses, getUserDailyLimit } = require('../utils/voteChecker');
const { getRandomAdComponents } = require('../utils/adManager');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('nichefinder')
        .setDescription('Find profitable e-commerce niches tailored to your goals.'),

    async execute(interaction) {
        const modal = new ModalBuilder()
            .setCustomId('nicheFinderModal')
            .setTitle('🎯 E-Commerce Niche Finder');

        const interestInput = new TextInputBuilder()
            .setCustomId('interest')
            .setLabel("Interests, Budget, or Preferred Market")
            .setStyle(TextInputStyle.Paragraph)
            .setRequired(true);

        const languageInput = new TextInputBuilder()
            .setCustomId('language')
            .setLabel("Output Language")
            .setStyle(TextInputStyle.Short)
            .setValue('English')
            .setRequired(true);

        modal.addComponents(
            new ActionRowBuilder().addComponents(interestInput),
            new ActionRowBuilder().addComponents(languageInput)
        );

        await interaction.showModal(modal);
    },

    async handleModal(interaction) {
        await interaction.deferReply();

        try {
            const { user } = interaction;
            const interest = interaction.fields.getTextInputValue('interest');
            const language = interaction.fields.getTextInputValue('language') || 'English';

            const hasVoted = await checkAndUpdateVoteStatus(user.id);
            const userData = updateUserUsage(user.id, hasVoted);
            const remainingUses = getRemainingUses(user.id);
            const dailyLimit = getUserDailyLimit(user.id);

            const systemPrompt = `You are a high-level e-commerce strategist. Output clean text in ${language}. Do NOT use Markdown tables or '##' headers. Use bold headers (**Header**) and bullet points (•).`;
            const userPrompt = `Identify 3 profitable e-commerce niches in ${language} based on: ${interest}.
Include target market details, competition level, and profit margins.`;

            const aiResponseText = await generateContentWithRetry(systemPrompt, userPrompt, 3);

            const embed = new EmbedBuilder()
                .setColor('#9B59B6')
                .setTitle(`🎯 Profitable Niches Found! (${language})`)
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
            console.error('NicheFinder Command Error:', error);
            await interaction.editReply('❌ An error occurred while finding niches.').catch(() => {});
        }
    }
};