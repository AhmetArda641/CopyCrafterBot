const { 
    SlashCommandBuilder, 
    EmbedBuilder, 
    ActionRowBuilder, 
    StringSelectMenuBuilder, 
    ButtonBuilder, 
    ButtonStyle, 
    MessageFlags 
} = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('help')
        .setDescription('Interactive help menu with category selection & advertising info.'),

    async execute(interaction) {
        // Ana Embed (Varsayılan Görünüm)
        const mainEmbed = new EmbedBuilder()
            .setColor('#10A37F')
            .setTitle('🚀 CopyCrafter AI — Command Directory')
            .setDescription('Select a category from the **dropdown menu below** to explore commands, limits, and banner advertising opportunities!')
            .addFields(
                { name: '✍️ Copywriting & Branding', value: 'Product descriptions, ad copy, brand names, and ad audits.', inline: true },
                { name: '🔍 Market Research & Tools', value: 'Niches, products, reviews, viral hooks, and ROAS calculator.', inline: true },
                { name: '📢 Banner Advertising', value: 'Promote your brand or server directly inside AI outputs!', inline: false }
            )
            .setFooter({ text: 'CopyCrafter AI • Select a category below' })
            .setTimestamp();

        // Açılır Menü (Select Menu)
        const selectMenu = new StringSelectMenuBuilder()
            .setCustomId('help_category_select')
            .setPlaceholder('Choose a category...')
            .addOptions([
                {
                    label: 'Copywriting & Branding',
                    description: 'View /craft, /adcopy, /brandname, and /adinspector',
                    value: 'help_copywriting',
                    emoji: '✍️'
                },
                {
                    label: 'Research & Growth Tools',
                    description: 'View /nichefinder, /productfinder, /reviewgen, /hookgen, and /roas',
                    value: 'help_research',
                    emoji: '🔍'
                },
                {
                    label: 'Account & Limits',
                    description: 'View /profile and /vote details',
                    value: 'help_account',
                    emoji: '📊'
                },
                {
                    label: 'Banner Advertising & Featured',
                    description: 'View /featured and banner ad placements',
                    value: 'help_ads',
                    emoji: '📢'
                }
            ]);

        // Link Butonları
        const buttonRow = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setLabel('💬 Support Server & Ad Inquiry')
                .setURL('https://discord.gg/GPPPBYBwRC')
                .setStyle(ButtonStyle.Link),
            new ButtonBuilder()
                .setLabel('⭐ Vote on Top.gg')
                .setURL(`https://top.gg/bot/${interaction.client.user.id}/vote`)
                .setStyle(ButtonStyle.Link)
        );

        const menuRow = new ActionRowBuilder().addComponents(selectMenu);

        const response = await interaction.reply({
            embeds: [mainEmbed],
            components: [menuRow, buttonRow],
            flags: MessageFlags.Ephemeral
        });

        // Menü Tıklamalarını Dinleyen Collector (60 Saniye Aktif)
        const collector = response.createMessageComponentCollector({ time: 60000 });

        collector.on('collect', async i => {
            if (i.customId === 'help_category_select') {
                const selectedValue = i.values[0];
                let updatedEmbed = new EmbedBuilder().setColor('#10A37F').setTimestamp();

                if (selectedValue === 'help_copywriting') {
                    updatedEmbed
                        .setTitle('✍️ Copywriting & Branding Commands')
                        .addFields(
                            { name: '• `/craft`', value: 'Generate SEO-optimized product titles and descriptions.' },
                            { name: '• `/adcopy`', value: 'Create high-converting ad copies for Meta, TikTok, and Google Ads.' },
                            { name: '• `/brandname`', value: 'Generate catchy brand names, taglines, and domain ideas.' },
                            { name: '• `/adinspector`', value: 'Audit and optimize your existing ad copy with AI analysis.' }
                        );
                } else if (selectedValue === 'help_research') {
                    updatedEmbed
                        .setTitle('🔍 Research & Growth Tools')
                        .addFields(
                            { name: '• `/nichefinder`', value: 'Discover high-margin, profitable e-commerce niches.' },
                            { name: '• `/productfinder`', value: 'Find winning problem-solving product concepts.' },
                            { name: '• `/reviewgen`', value: 'Create realistic 5-star customer reviews for social proof.' },
                            { name: '• `/hookgen`', value: 'Generate viral short-form video hooks for TikTok and Reels.' },
                            { name: '• `/roas`', value: 'Calculate break-even ROAS and pre-ad profit margins instantly.' }
                        );
                } else if (selectedValue === 'help_account') {
                    updatedEmbed
                        .setTitle('📊 Account & Usage Limits')
                        .addFields(
                            { name: '• `/profile`', value: 'Check your remaining daily generations and voter status.' },
                            { name: '• `/vote`', value: 'Vote for CopyCrafter AI on Top.gg to unlock **6 daily uses** instead of 1!' }
                        );
                } else if (selectedValue === 'help_ads') {
                    updatedEmbed
                        .setTitle('📢 Visual Banner Advertising & Partnerships')
                        .setDescription('Promote your brand, e-commerce store, or Discord server across all bot outputs!')
                        .addFields(
                            { name: '• `/featured`', value: 'Showcase currently featured sponsors and special partner offers.' },
                            { name: '🎯 How Banner Ads Work', value: 'Your **visual banner (PNG/GIF)**, custom description, and clickable button will be attached to AI outputs in rotation.' },
                            { name: '📩 How to Apply', value: 'Click the **Support Server** button below, join our Discord, and **open a ticket** to place your ad!' }
                        );
                }

                await i.update({ embeds: [updatedEmbed] });
            }
        });

        collector.on('end', () => {
            selectMenu.setDisabled(true);
            const disabledMenuRow = new ActionRowBuilder().addComponents(selectMenu);
            interaction.editReply({ components: [disabledMenuRow, buttonRow] }).catch(() => {});
        });
    }
};