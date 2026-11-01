const { SlashCommandBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, EmbedBuilder } = require('discord.js');
const { generateContentWithRetry } = require('../utils/aiEngine');
const { checkAndUpdateVoteStatus, updateUserUsage, getRemainingUses, getUserDailyLimit } = require('../utils/voteChecker');
const { getRandomAdComponents } = require('../utils/adManager');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('hookgen')
        .setDescription('Generate viral TikTok & Reels video hooks.'),

    async execute(interaction) {
        const modal = new ModalBuilder()
            .setCustomId('hookGenModal')
            .setTitle('🎣 Viral Video Hook Generator');

        const productInput = new TextInputBuilder()
            .setCustomId('product')
            .setLabel("Product / Service & Main Benefit")
            .setStyle(TextInputStyle.Paragraph)
            .setRequired(true);

        const audienceInput = new TextInputBuilder()
            .setCustomId('audience')
            .setLabel("Target Audience (e.g. Gen Z, Moms)")
            .setStyle(TextInputStyle.Short)
            .setRequired(true);

        const languageInput = new TextInputBuilder()
            .setCustomId('language')
            .setLabel("Output Language")
            .setStyle(TextInputStyle.Short)
            .setValue('English')
            .setRequired(true);

        modal.addComponents(
            new ActionRowBuilder().addComponents(productInput),
            new ActionRowBuilder().addComponents(audienceInput),
            new ActionRowBuilder().addComponents(languageInput)
        );

        await interaction.showModal(modal);
    },

    async handleModal(interaction) {
        await interaction.deferReply();

        try {
            const { user } = interaction;
            const product = interaction.fields.getTextInputValue('product');
            const audience = interaction.fields.getTextInputValue('audience');
            const language = interaction.fields.getTextInputValue('language') || 'English';

            const hasVoted = await checkAndUpdateVoteStatus(user.id);
            const userData = updateUserUsage(user.id, hasVoted);
            const remainingUses = getRemainingUses(user.id);
            const dailyLimit = getUserDailyLimit(user.id);

            const systemPrompt = `You are a viral short-form video strategist. Output clean text in ${language}. Do NOT use Markdown tables or '##' headers. Use bold headers (**Header**) and bullet points (•).`;
            const userPrompt = `Create 5 viral video hooks for TikTok/Reels in ${language} about:
- Product: ${product}
- Audience: ${audience}

Provide:
• **5 Scroll-Stopping Hooks** (First 3 seconds)
• **Visual On-Screen Text Suggestions**
• **Video Action Ideas**`;

            const aiResponseText = await generateContentWithRetry(systemPrompt, userPrompt, 3);

            const embed = new EmbedBuilder()
                .setColor('#E91E63')
                .setTitle(`🎣 Viral Video Hooks Created! (${language})`)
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
            console.error('HookGen Command Error:', error);
            await interaction.editReply('❌ An error occurred while generating hooks.').catch(() => {});
        }
    }
};