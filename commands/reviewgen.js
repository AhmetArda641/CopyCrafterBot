const { SlashCommandBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, EmbedBuilder } = require('discord.js');
const { generateContentWithRetry } = require('../utils/aiEngine');
const { checkAndUpdateVoteStatus, updateUserUsage, getRemainingUses, getUserDailyLimit } = require('../utils/voteChecker');
const { getRandomAdComponents } = require('../utils/adManager');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('reviewgen')
        .setDescription('Generate realistic 5-star customer reviews for social proof.'),

    async execute(interaction) {
        const modal = new ModalBuilder()
            .setCustomId('reviewGenModal')
            .setTitle('⭐ Customer Review Generator');

        const productInput = new TextInputBuilder()
            .setCustomId('product')
            .setLabel("Product Name & Key Feature")
            .setStyle(TextInputStyle.Paragraph)
            .setRequired(true);

        const countInput = new TextInputBuilder()
            .setCustomId('count')
            .setLabel("Tone / Angle (e.g. Excited, Fast Delivery)")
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
            new ActionRowBuilder().addComponents(countInput),
            new ActionRowBuilder().addComponents(languageInput)
        );

        await interaction.showModal(modal);
    },

    async handleModal(interaction) {
        await interaction.deferReply();

        try {
            const { user } = interaction;
            const product = interaction.fields.getTextInputValue('product');
            const angle = interaction.fields.getTextInputValue('count');
            const language = interaction.fields.getTextInputValue('language') || 'English';

            const hasVoted = await checkAndUpdateVoteStatus(user.id);
            const userData = updateUserUsage(user.id, hasVoted);
            const remainingUses = getRemainingUses(user.id);
            const dailyLimit = getUserDailyLimit(user.id);

            const systemPrompt = `You are a social proof specialist. Output clean text in ${language}. Do NOT use Markdown tables or '##' headers. Use bold headers (**Header**) and bullet points (•).`;
            const userPrompt = `Generate 3 realistic 5-star customer reviews in ${language} for:
- Product: ${product}
- Focus Angle: ${angle}

Include customer names, star ratings, and authentic feedback.`;

            const aiResponseText = await generateContentWithRetry(systemPrompt, userPrompt, 3);

            const embed = new EmbedBuilder()
                .setColor('#2ECC71')
                .setTitle(`⭐ Authentic Reviews Created! (${language})`)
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
            console.error('ReviewGen Command Error:', error);
            await interaction.editReply('❌ An error occurred while generating reviews.').catch(() => {});
        }
    }
};