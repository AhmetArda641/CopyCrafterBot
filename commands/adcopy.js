const { SlashCommandBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, EmbedBuilder } = require('discord.js');
const { generateContentWithRetry } = require('../utils/aiEngine');
const { checkAndUpdateVoteStatus, updateUserUsage, getRemainingUses, getUserDailyLimit } = require('../utils/voteChecker');
const { getRandomAdComponents } = require('../utils/adManager');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('adcopy')
        .setDescription('Generate high-converting ad copy for Meta, TikTok, and Google.'),

    async execute(interaction) {
        const modal = new ModalBuilder()
            .setCustomId('adCopyModal')
            .setTitle('📢 AI Ad Copy Generator');

        const productInput = new TextInputBuilder()
            .setCustomId('product')
            .setLabel("Product / Service Name & Features")
            .setStyle(TextInputStyle.Paragraph)
            .setRequired(true);

        const platformInput = new TextInputBuilder()
            .setCustomId('platform')
            .setLabel("Target Platform (Meta, TikTok, Google)")
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('e.g. TikTok & Instagram Ads')
            .setRequired(true);

        const languageInput = new TextInputBuilder()
            .setCustomId('language')
            .setLabel("Output Language")
            .setStyle(TextInputStyle.Short)
            .setValue('English')
            .setRequired(true);

        modal.addComponents(
            new ActionRowBuilder().addComponents(productInput),
            new ActionRowBuilder().addComponents(platformInput),
            new ActionRowBuilder().addComponents(languageInput)
        );

        await interaction.showModal(modal);
    },

    async handleModal(interaction) {
        await interaction.deferReply();

        try {
            const { user } = interaction;
            const product = interaction.fields.getTextInputValue('product');
            const platform = interaction.fields.getTextInputValue('platform');
            const language = interaction.fields.getTextInputValue('language') || 'English';

            const hasVoted = await checkAndUpdateVoteStatus(user.id);
            const userData = updateUserUsage(user.id, hasVoted);
            const remainingUses = getRemainingUses(user.id);
            const dailyLimit = getUserDailyLimit(user.id);

            const systemPrompt = `You are a world-class performance marketing copywriter. Output clean text in ${language}. Do NOT use Markdown tables or '##' headers. Use bold headers (**Header**) and bullet points (•).`;
            const userPrompt = `Create high-converting ad copy for ${platform} about: ${product}. Include:
• **Hook Options** (3 scroll-stopping hooks)
• **Ad Body Copy** (Persuasive body text)
• **Call to Action (CTA)**`;

            const aiResponseText = await generateContentWithRetry(systemPrompt, userPrompt, 3);

            const embed = new EmbedBuilder()
                .setColor('#E74C3C')
                .setTitle(`📢 AI Ad Copy Created! (${language})`)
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
            console.error('AdCopy Command Error:', error);
            await interaction.editReply('❌ An error occurred while generating ad copy.').catch(() => {});
        }
    }
};