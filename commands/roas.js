const { SlashCommandBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, EmbedBuilder } = require('discord.js');
const { getRandomAdComponents } = require('../utils/adManager');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('roas')
        .setDescription('Calculate break-even ROAS and profit margins via interactive form.'),

    async execute(interaction) {
        const modal = new ModalBuilder()
            .setCustomId('roasModal')
            .setTitle('🧮 ROAS & Margin Calculator');

        const priceInput = new TextInputBuilder()
            .setCustomId('price')
            .setLabel("Selling Price ($)")
            .setPlaceholder("e.g. 49.99")
            .setStyle(TextInputStyle.Short)
            .setRequired(true);

        const cogsInput = new TextInputBuilder()
            .setCustomId('cogs')
            .setLabel("Product Cost / COGS ($)")
            .setPlaceholder("e.g. 12.50")
            .setStyle(TextInputStyle.Short)
            .setRequired(true);

        const shippingInput = new TextInputBuilder()
            .setCustomId('shipping')
            .setLabel("Shipping & Handling Cost ($)")
            .setPlaceholder("e.g. 5.00 (Optional)")
            .setStyle(TextInputStyle.Short)
            .setRequired(false);

        const feesInput = new TextInputBuilder()
            .setCustomId('fees')
            .setLabel("Payment Gateway & Misc Fees ($)")
            .setPlaceholder("e.g. 2.00 (Optional)")
            .setStyle(TextInputStyle.Short)
            .setRequired(false);

        modal.addComponents(
            new ActionRowBuilder().addComponents(priceInput),
            new ActionRowBuilder().addComponents(cogsInput),
            new ActionRowBuilder().addComponents(shippingInput),
            new ActionRowBuilder().addComponents(feesInput)
        );

        await interaction.showModal(modal);
    },

    async handleModal(interaction) {
        await interaction.deferReply();

        try {
            const price = parseFloat(interaction.fields.getTextInputValue('price').replace(',', '.'));
            const cogs = parseFloat(interaction.fields.getTextInputValue('cogs').replace(',', '.'));
            const shipping = parseFloat(interaction.fields.getTextInputValue('shipping').replace(',', '.')) || 0;
            const fees = parseFloat(interaction.fields.getTextInputValue('fees').replace(',', '.')) || 0;

            if (isNaN(price) || isNaN(cogs)) {
                return interaction.editReply('❌ Please enter valid numbers for Price and COGS.');
            }

            const totalCost = cogs + shipping + fees;
            const netProfit = price - totalCost;

            if (netProfit <= 0) {
                return interaction.editReply('❌ Product cost exceeds the selling price! You are operating at a loss before ad spend.');
            }

            const profitMargin = ((netProfit / price) * 100).toFixed(2);
            const breakEvenRoas = (price / netProfit).toFixed(2);

            const embed = new EmbedBuilder()
                .setColor('#2ECC71')
                .setTitle('🧮 ROAS & Profitability Metrics')
                .addFields(
                    { name: '💵 Selling Price', value: `$${price.toFixed(2)}`, inline: true },
                    { name: '📦 Total Expenses', value: `$${totalCost.toFixed(2)}`, inline: true },
                    { name: '💰 Net Profit (Pre-Ads)', value: `$${netProfit.toFixed(2)}`, inline: true },
                    { name: '📈 Profit Margin', value: `${profitMargin}%`, inline: true },
                    { name: '🎯 Break-Even ROAS', value: `**${breakEvenRoas}x**`, inline: true },
                    { name: '💡 Target ROAS', value: `**${(parseFloat(breakEvenRoas) + 0.5).toFixed(2)}x+**`, inline: true }
                )
                .setFooter({ text: 'CopyCrafter AI • E-Commerce Profit Calculator' })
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
            console.error('ROAS Modal Error:', error);
            await interaction.editReply('❌ An error occurred while calculating ROAS.').catch(() => {});
        }
    }
};