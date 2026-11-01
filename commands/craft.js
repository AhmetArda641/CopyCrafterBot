const { SlashCommandBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, EmbedBuilder } = require('discord.js');
const { generateContentWithRetry } = require('../utils/aiEngine');
const { checkAndUpdateVoteStatus, updateUserUsage, getRemainingUses, getUserDailyLimit } = require('../utils/voteChecker');
const { getRandomAdComponents } = require('../utils/adManager');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('craft')
        .setDescription('Generate high-converting product title & description (Multi-language)'),

    async execute(interaction) {
        const modal = new ModalBuilder()
            .setCustomId('copyCraftModal')
            .setTitle('✨ CopyCrafter AI Generator');

        const productNameInput = new TextInputBuilder()
            .setCustomId('productName')
            .setLabel("Product Name & Features")
            .setStyle(TextInputStyle.Paragraph)
            .setPlaceholder('e.g., Ergonomic Office Chair, Lumbar Support, Breathable Mesh...')
            .setRequired(true);

        const targetAudienceInput = new TextInputBuilder()
            .setCustomId('targetAudience')
            .setLabel("Target Audience / Ideal Customer")
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('e.g., Remote Workers, Gamers, Office Professionals...')
            .setRequired(true);

        const toneInput = new TextInputBuilder()
            .setCustomId('tone')
            .setLabel("Brand Tone / Vibe")
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('e.g., Professional, Luxurious, Energetic, Minimalist...')
            .setRequired(true);

        const languageInput = new TextInputBuilder()
            .setCustomId('language')
            .setLabel("Output Language")
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('e.g., English, Turkish, German, Spanish...')
            .setValue('English')
            .setRequired(true);

        modal.addComponents(
            new ActionRowBuilder().addComponents(productNameInput),
            new ActionRowBuilder().addComponents(targetAudienceInput),
            new ActionRowBuilder().addComponents(toneInput),
            new ActionRowBuilder().addComponents(languageInput)
        );

        await interaction.showModal(modal);
    },

    async handleModal(interaction) {
        await interaction.deferReply();

        try {
            const { user } = interaction;

            const productName = interaction.fields.getTextInputValue('productName');
            const targetAudience = interaction.fields.getTextInputValue('targetAudience');
            const tone = interaction.fields.getTextInputValue('tone');
            const language = interaction.fields.getTextInputValue('language') || 'English';

            const hasVoted = await checkAndUpdateVoteStatus(user.id);
            const userData = updateUserUsage(user.id, hasVoted);
            const remainingUses = getRemainingUses(user.id);
            const dailyLimit = getUserDailyLimit(user.id);

            const systemPrompt = `You are an elite e-commerce copywriter. Write clean Discord text in ${language}.
DO NOT use Markdown tables. DO NOT use '##' headers. Use bold headers (**Header**) and bullet points (•).`;

            const userPrompt = `
Generate copy in ${language} for:
- Product: ${productName}
- Target Audience: ${targetAudience}
- Tone: ${tone}

Provide:
• **SEO-Optimized Title** (Catchy & High Conversion)
• **Hook Statement** (Attention grabber)
• **Key Benefits** (3-4 Bullet points focusing on outcomes)
• **Product Description** (Engaging paragraph)
• **Call to Action (CTA)**`;

            const aiResponseText = await generateContentWithRetry(systemPrompt, userPrompt, 3);

            const embed = new EmbedBuilder()
                .setColor('#10A37F')
                .setTitle(`✨ AI Product Copy Ready! (${language})`)
                .setDescription(aiResponseText.substring(0, 3800))
                .setFooter({ text: `CopyCrafter AI • ${remainingUses}/${dailyLimit} left today` })
                .setTimestamp();

            // Hazırlanan ana embed
            const embeds = [embed];
            let components = [];

            // Eğer sistemde aktif sponsor/banner reklamı varsa otomatik alt alan olarak ekle
            const adData = getRandomAdComponents();
            if (adData) {
                embeds.push(adData.embeds[0]);
                components = adData.components;
            }

            await interaction.editReply({ embeds, components });

        } catch (error) {
            console.error('Craft Command Error:', error);
            await interaction.editReply('❌ An error occurred while generating copy. Please try again.').catch(() => {});
        }
    }
};