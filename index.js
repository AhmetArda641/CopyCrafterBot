// index.js (Main File)
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { 
    Client, 
    GatewayIntentBits, 
    Collection, 
    REST, 
    Routes, 
    ActivityType, 
    EmbedBuilder, 
    ActionRowBuilder, 
    ButtonBuilder, 
    ButtonStyle, 
    MessageFlags 
} = require('discord.js');
const { AutoPoster } = require('topgg-autoposter');
const { checkUserVote, userUsage, checkAndUpdateVoteStatus, getUserDailyLimit, addUserUsage } = require('./utils/voteChecker');
const { getAds, saveAds } = require('./utils/adManager');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers
    ]
});

client.commands = new Collection();
const OWNER_ID = '1149761110099107850';
const SUPPORT_GUILD_ID = '1419306586815332476';
const VOTE_CHANNEL_ID = '1426616820252545064';
const STATS_CHANNEL_ID = '1422638549483913216';
const guildConfigPath = path.join(__dirname, 'data/guildConfig.json');

// Guild Config Helper
function getGuildAllowedChannel(guildId) {
    if (!fs.existsSync(guildConfigPath)) return null;
    const config = JSON.parse(fs.readFileSync(guildConfigPath, 'utf8'));
    return config[guildId] || null;
}

// Top.gg AutoPoster Integration
if (process.env.TOPGG_TOKEN) {
    const poster = AutoPoster(process.env.TOPGG_TOKEN, client);
    poster.on('posted', (stats) => console.log(`✅ Server count posted to Top.gg: ${stats.serverCount} servers!`));
    poster.on('error', (err) => console.error('❌ Top.gg poster error:', err.message));
}

// 1. LOAD COMMANDS
const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));
const commandsData = [];

for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    const command = require(filePath);
    if ('data' in command && 'execute' in command) {
        client.commands.set(command.data.name, command);
        commandsData.push(command.data.toJSON());
    }
}

// 2. DISCORD SLASH REGISTRATION
const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);
async function registerCommands() {
    try {
        console.log('Registering slash commands...');
        await rest.put(Routes.applicationCommands(process.env.CLIENT_ID), { body: commandsData });
        console.log('✅ Global slash commands registered successfully!');
    } catch (error) {
        console.error('Command registration error:', error);
    }
}

// 3. STATS CHANNEL AUTO-POSTER (Her 30 Dakikada Bir Discord Kanalına Mesaj Atar)
async function postStatsToChannel() {
    try {
        const channel = await client.channels.fetch(STATS_CHANNEL_ID).catch(() => null);
        if (!channel) {
            return console.log(`❌ Stats channel not found (${STATS_CHANNEL_ID})`);
        }

        const totalGuilds = client.guilds.cache.size;
        const totalUsers = client.guilds.cache.reduce((acc, guild) => acc + guild.memberCount, 0);

        const statsEmbed = new EmbedBuilder()
            .setColor('#10A37F')
            .setTitle('📊 CopyCrafter AI — Live System Stats')
            .addFields(
                { name: '🌐 Total Servers', value: `\`${totalGuilds}\` servers`, inline: true },
                { name: '👥 Total Users', value: `\`${totalUsers}\` users`, inline: true }
            )
            .setFooter({ text: 'Auto-updated every 30 minutes • System Stats' })
            .setTimestamp();

        await channel.send({ embeds: [statsEmbed] });
        console.log(`✅ Live stats posted to Discord channel (${STATS_CHANNEL_ID})`);
    } catch (error) {
        console.error('Stats Channel Post Error:', error);
    }
}

// 4. WELCOME MESSAGE (GuildJoin)
client.on('guildCreate', async guild => {
    try {
        const defaultChannel = guild.systemChannel || guild.channels.cache.find(c => c.isTextBased() && c.permissionsFor(guild.members.me).has('SendMessages'));
        if (!defaultChannel) return;

        const welcomeEmbed = new EmbedBuilder()
            .setColor('#10A37F')
            .setTitle('🚀 Thanks for inviting CopyCrafter AI!')
            .setDescription('Your ultimate AI-powered e-commerce assistant is now ready to use.')
            .addFields(
                { name: '📌 Getting Started', value: 'Type `/help` to see all available commands.' },
                { name: '⚙️ Admin Setup', value: 'Restrict AI commands to a specific channel using `/setchannel #channel`.' }
            )
            .setFooter({ text: 'CopyCrafter AI • Ready to scale your business' })
            .setTimestamp();

        await defaultChannel.send({ embeds: [welcomeEmbed] });
    } catch (err) {
        console.error('GuildJoin welcome message error:', err);
    }
});

// 5. OWNER COMMANDS (c!limit add & c!ad)
client.on('messageCreate', async message => {
    if (message.author.bot || !message.content.startsWith('c!')) return;
    const args = message.content.slice(2).trim().split(/ +/);
    const command = args.shift().toLowerCase();

    if (message.author.id === OWNER_ID) {
        // Limit Command: c!limit add <user_id> <amount>
        if (command === 'limit') {
            const action = args[0];
            const targetUserId = args[1];
            const amount = parseInt(args[2]);

            if (action === 'add' && targetUserId && !isNaN(amount)) {
                addUserUsage(targetUserId, amount);
                return message.reply(`✅ Added ${amount} bonus uses to user ${targetUserId}. New daily limit: ${getUserDailyLimit(targetUserId)}`);
            } else {
                return message.reply('❌ Usage: `c!limit add <user_id> <amount>`');
            }
        }

        // Banner Ad Management Commands
        if (command === 'ad') {
            const subCommand = args[0];

            if (subCommand === 'add') {
                const rawContent = args.slice(1).join(' ');
                const [title, description, imageUrl, buttonLabel, buttonUrl] = rawContent.split('|').map(s => s ? s.trim() : '');

                if (!title || !description || !imageUrl || !buttonUrl) {
                    return message.reply('❌ Usage: `c!ad add Title | Description | ImageURL | ButtonLabel | TargetLink`');
                }

                const ads = getAds();
                const newAd = {
                    id: Date.now().toString(),
                    title,
                    description,
                    imageUrl,
                    buttonLabel: buttonLabel || 'Learn More',
                    buttonUrl,
                    active: true
                };

                ads.push(newAd);
                saveAds(ads);
                return message.reply(`✅ Banner ad added successfully!\n🆔 **ID:** \`${newAd.id}\``);
            }

            if (subCommand === 'list') {
                const ads = getAds();
                if (ads.length === 0) return message.reply('ℹ️ No active banner ads found.');
                const listText = ads.map(a => `• **ID:** \`${a.id}\` | **Title:** ${a.title}`).join('\n');
                return message.reply(`📢 **Active Banner Ads:**\n${listText}`);
            }

            if (subCommand === 'remove') {
                const adId = args[1];
                if (!adId) return message.reply('❌ Specify an ad ID to remove: `c!ad remove <ad_id>`');
                let ads = getAds();
                const initialLength = ads.length;
                ads = ads.filter(a => a.id !== adId);

                if (ads.length === initialLength) {
                    return message.reply('❌ No ad found matching that ID.');
                }

                saveAds(ads);
                return message.reply(`✅ Ad ID: \`${adId}\` deleted successfully.`);
            }
        }
    }
});

// 6. INTERACTION LISTENER
client.on('interactionCreate', async interaction => {
    if (interaction.isChatInputCommand()) {
        const command = client.commands.get(interaction.commandName);
        if (!command) return;

        // Channel Restrict Check
        const allowedChannelId = getGuildAllowedChannel(interaction.guildId);
        if (allowedChannelId && interaction.channelId !== allowedChannelId && !interaction.memberPermissions?.has('ManageGuild')) {
            return interaction.reply({
                content: `❌ AI commands are restricted to <#${allowedChannelId}> in this server!`,
                flags: MessageFlags.Ephemeral
            });
        }

        // Limit Check
        const aiCommands = ['craft', 'nichefinder', 'productfinder', 'adcopy', 'brandname', 'reviewgen', 'hookgen', 'adinspector'];
        if (aiCommands.includes(interaction.commandName)) {
            const userData = userUsage.get(interaction.user.id) || { count: 0 };
            const dailyLimit = getUserDailyLimit(interaction.user.id);

            if (userData.count >= dailyLimit) {
                const limitEmbed = new EmbedBuilder()
                    .setColor('#FFA500')
                    .setTitle('📊 Daily Limit Reached')
                    .setDescription(`**You've used all your daily generations!**\n\nLimit: **${dailyLimit}** generation(s) per day.`)
                    .setFooter({ text: 'Use /vote to get more uses daily' });
                return interaction.reply({ embeds: [limitEmbed], flags: MessageFlags.Ephemeral });
            }
        }

        try {
            await command.execute(interaction);
        } catch (error) {
            console.error('Command Execution Error:', error);
        }

    } else if (interaction.isButton()) {
        if (interaction.customId.startsWith('redo_')) {
            const cmdName = interaction.customId.split('_')[1];
            const command = client.commands.get(cmdName);
            if (command) {
                await command.execute(interaction);
            }
        }
    } else if (interaction.isModalSubmit()) {
        try {
            const modalMap = {
                'nicheFinderModal': 'nichefinder',
                'productFinderModal': 'productfinder',
                'copyCraftModal': 'craft',
                'adCopyModal': 'adcopy',
                'brandNameModal': 'brandname',
                'reviewGenModal': 'reviewgen',
                'hookGenModal': 'hookgen',
                'adInspectorModal': 'adinspector',
                'roasModal': 'roas'
            };

            const cmdName = modalMap[interaction.customId];
            if (cmdName) {
                const command = client.commands.get(cmdName);
                if (command && command.handleModal) await command.handleModal(interaction);
            }
        } catch (err) {
            console.error('Modal execution error:', err);
        }
    }
});

// 7. VOTE NOTIFICATION CHECK
async function sendVoteAnnouncement(userId) {
    try {
        const guild = await client.guilds.fetch(SUPPORT_GUILD_ID).catch(() => null);
        if (!guild) return;
        const channel = await guild.channels.fetch(VOTE_CHANNEL_ID).catch(() => null);
        if (!channel) return;
        const voter = await client.users.fetch(userId).catch(() => null);
        if (!voter) return;

        const voteEmbed = new EmbedBuilder()
            .setColor('#FFD700')
            .setTitle('🎉 New Vote Received!')
            .setDescription('Thank you for supporting CopyCrafter AI! 🚀')
            .addFields(
                { name: '👤 Voter', value: `${voter} (\`${voter.tag}\`)`, inline: true },
                { name: '🎁 Rewards Activated', value: '• **6 daily generations** ✅\n• **Priority support** ✅', inline: false }
            )
            .setThumbnail(voter.displayAvatarURL())
            .setFooter({ text: 'CopyCrafter AI • Vote System' })
            .setTimestamp();

        const actionRow = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setLabel('🎯 Vote Now').setURL(`https://top.gg/bot/${client.user.id}/vote`).setStyle(ButtonStyle.Link)
        );

        await channel.send({ embeds: [voteEmbed], components: [actionRow] });
    } catch (err) {
        console.error('Vote notification error:', err);
    }
}

setInterval(async () => {
    for (const [userId, userData] of userUsage.entries()) {
        const hasVoted = await checkUserVote(userId);
        if (hasVoted && !userData.isVoter) {
            userData.isVoter = true;
            userUsage.set(userId, userData);
            await sendVoteAnnouncement(userId);
        }
    }
}, 5 * 60 * 1000);

// READY EVENT (With Rotating Status & Channel Auto-Stats)
client.once('clientReady', () => {
    console.log(`Bot Online! Logged in as: ${client.user.tag}`);
    console.log(`Monitoring ${client.guilds.cache.size} servers`);

    // Dönen Status Mesajları
    const activities = [
        { name: 'E-commerce Tools | /help', type: ActivityType.Playing },
        { name: 'Want Banner Ads? Open a Ticket in Support!', type: ActivityType.Watching }
    ];

    let activityIndex = 0;

    client.user.setPresence({
        activities: [activities[0]],
        status: 'online'
    });

    setInterval(() => {
        activityIndex = (activityIndex + 1) % activities.length;
        client.user.setActivity(activities[activityIndex]);
    }, 15000);

    // Stats Kanalına Otomatik Post (İlk açılışta ve her 30 dk'da bir)
    postStatsToChannel();
    setInterval(postStatsToChannel, 30 * 60 * 1000);

    registerCommands();
});

client.login(process.env.DISCORD_TOKEN);