const { SlashCommandBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, EmbedBuilder } = require('discord.js');
const { generateContentWithRetry } = require('../utils/aiEngine');
const { checkAndUpdateVoteStatus, updateUserUsage, getRemainingUses, getUserDailyLimit } = require('../utils/voteChecker');
const { getRandomAdComponents } = require('../utils/adManager');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('brandname')
        .setDescription('Generate creative brand names, taglines, and domain ideas.'),

    async execute(interaction) {
        const modal = new ModalBuilder()
            .setCustomId('brandNameModal')
            .setTitle('💡 Brand Name & Slogan Generator');

        const nicheInput = new TextInputBuilder()
            .setCustomId('niche')
            .setLabel("Niche / Industry & Key Product")
            .setStyle(TextInputStyle.Paragraph)
            .setRequired(true);

        const styleInput = new TextInputBuilder()
            .setCustomId('style')
            .setLabel("Brand Style (Minimal, Tech, Luxury, Catchy)")
            .setStyle(TextInputStyle.Short)
            .setRequired(true);

        const languageInput = new TextInputBuilder()
            .setCustomId('language')
            .setLabel("Output Language")
            .setStyle(TextInputStyle.Short)
            .setValue('English')
            .setRequired(true);

        modal.addComponents(
            new ActionRowBuilder().addComponents(nicheInput),
            new ActionRowBuilder().addComponents(styleInput),
            new ActionRowBuilder().addComponents(languageInput)
        );

        await interaction.showModal(modal);
    },

    async handleModal(interaction) {
        await interaction.deferReply();

        try {
            const { user } = interaction;
            const niche = interaction.fields.getTextInputValue('niche');
            const style = interaction.fields.getTextInputValue('style');
            const language = interaction.fields.getTextInputValue('language') || 'English';

            const hasVoted = await checkAndUpdateVoteStatus(user.id);
            const userData = updateUserUsage(user.id, hasVoted);
            const remainingUses = getRemainingUses(user.id);
            const dailyLimit = getUserDailyLimit(user.id);

            const systemPrompt = `You are a brand naming and identity expert. Output clean text in ${language}. Do NOT use Markdown tables or '##' headers. Use bold headers (**Header**) and bullet points (•).`;
            const userPrompt = `Generate brand identity concepts in ${language} for:
- Niche: ${niche}
- Style: ${style}

Provide:
• **5 Brand Name Concepts** (With short explanation for each)
• **Matching Taglines / Slogans**
• **Suggested Domain Extensions** (.com, .io, .co)`;

            const aiResponseText = await generateContentWithRetry(systemPrompt, userPrompt, 3);

            const embed = new EmbedBuilder()
                .setColor('#F1C40F')
                .setTitle(`💡 Brand Concepts Generated! (${language})`)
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
            console.error('BrandName Command Error:', error);
            await interaction.editReply('❌ An error occurred while generating brand names.').catch(() => {});
        }
    }
};