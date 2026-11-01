const { SlashCommandBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, EmbedBuilder } = require('discord.js');
const { generateContentWithRetry } = require('../utils/aiEngine');
const { checkAndUpdateVoteStatus, updateUserUsage, getRemainingUses, getUserDailyLimit } = require('../utils/voteChecker');
const { getRandomAdComponents } = require('../utils/adManager');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('productfinder')
        .setDescription('Discover winning e-commerce products with high margins.'),

    async execute(interaction) {
        const modal = new ModalBuilder()
            .setCustomId('productFinderModal')
            .setTitle('🔍 Winning Product Finder');

        const nicheInput = new TextInputBuilder()
            .setCustomId('niche')
            .setLabel("Selected Niche / Category")
            .setStyle(TextInputStyle.Paragraph)
            .setRequired(true);

        const languageInput = new TextInputBuilder()
            .setCustomId('language')
            .setLabel("Output Language")
            .setStyle(TextInputStyle.Short)
            .setValue('English')
            .setRequired(true);

        modal.addComponents(
            new ActionRowBuilder().addComponents(nicheInput),
            new ActionRowBuilder().addComponents(languageInput)
        );

        await interaction.showModal(modal);
    },

    async handleModal(interaction) {
        await interaction.deferReply();

        try {
            const { user } = interaction;
            const niche = interaction.fields.getTextInputValue('niche');
            const language = interaction.fields.getTextInputValue('language') || 'English';

            const hasVoted = await checkAndUpdateVoteStatus(user.id);
            const userData = updateUserUsage(user.id, hasVoted);
            const remainingUses = getRemainingUses(user.id);
            const dailyLimit = getUserDailyLimit(user.id);

            const systemPrompt = `You are a product research expert. Output clean text in ${language}. Do NOT use Markdown tables or '##' headers. Use bold headers (**Header**) and bullet points (•).`;
            const userPrompt = `Find 3 winning products in ${language} for the niche: ${niche}.
Include problem-solving factor, estimated markup, and selling angles.`;

            const aiResponseText = await generateContentWithRetry(systemPrompt, userPrompt, 3);

            const embed = new EmbedBuilder()
                .setColor('#34495E')
                .setTitle(`🔍 Winning Products Discovered! (${language})`)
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
            console.error('ProductFinder Command Error:', error);
            await interaction.editReply('❌ An error occurred while finding products.').catch(() => {});
        }
    }
};