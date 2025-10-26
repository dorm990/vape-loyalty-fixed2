require('dotenv').config();
const express = require('express');
const { Pool } = require('pg');
const TelegramBot = require('node-telegram-bot-api');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static('public'));

// Database connection with proper error handling
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

// Test database connection
pool.connect((err, client, release) => {
    if (err) {
        console.error('❌ Ошибка подключения к БД:', err.message);
    } else {
        console.log('✅ База данных подключена');
        release();
    }
});

// Telegram Bot (webhook mode - NO polling!)
const bot = new TelegramBot(process.env.TELEGRAM_BOT_TOKEN, { polling: false });

// Set webhook (only in production)
if (process.env.NODE_ENV === 'production' && process.env.RENDER_EXTERNAL_HOSTNAME) {
    const webhookUrl = `https://${process.env.RENDER_EXTERNAL_HOSTNAME}/webhook`;
    bot.setWebHook(webhookUrl).then(() => {
        console.log('✅ Webhook установлен:', webhookUrl);
    }).catch(err => {
        console.error('❌ Ошибка установки webhook:', err.message);
    });
}

// Webhook endpoint
app.post('/webhook', (req, res) => {
    bot.processUpdate(req.body);
    res.sendStatus(200);
});

// Bot commands
bot.onText(/\/start/, async (msg) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;
    const username = msg.from.username || '';
    const firstName = msg.from.first_name || '';
    const lastName = msg.from.last_name || '';

    try {
        // Create or update user
        await pool.query(`
            INSERT INTO users (telegram_id, username, first_name, last_name, points)
            VALUES ($1, $2, $3, $4, 0)
            ON CONFLICT (telegram_id) 
            DO UPDATE SET username = $2, first_name = $3, last_name = $4
        `, [userId, username, firstName, lastName]);

        const webAppUrl = process.env.WEB_APP_URL || `https://${process.env.RENDER_EXTERNAL_HOSTNAME}` || 'http://localhost:3000';

        bot.sendMessage(chatId, `🎉 Добро пожаловать в программу лояльности Vape Shop!\n\n💰 Зарабатывайте баллы за покупки\n🎁 Обменивайте на подарки\n♻️ Сдавайте старые устройства`, {
            reply_markup: {
                inline_keyboard: [
                    [{ text: '🚀 Открыть приложение', web_app: { url: webAppUrl } }],
                    [{ text: '💰 Мой баланс', callback_data: 'balance' }],
                    [{ text: '🎁 Каталог наград', callback_data: 'rewards' }]
                ]
            }
        });
    } catch (error) {
        console.error('Ошибка в /start:', error);
        bot.sendMessage(chatId, '❌ Произошла ошибка. Попробуйте позже.');
    }
});

bot.on('callback_query', async (query) => {
    const chatId = query.message.chat.id;
    const userId = query.from.id;

    try {
        if (query.data === 'balance') {
            const result = await pool.query('SELECT points FROM users WHERE telegram_id = $1', [userId]);
            const points = result.rows[0]?.points || 0;
            bot.answerCallbackQuery(query.id, { text: `💰 Ваш баланс: ${points} баллов` });
        } else if (query.data === 'rewards') {
            const result = await pool.query('SELECT * FROM rewards WHERE is_active = true ORDER BY points_cost');
            let message = '🎁 Доступные награды:\n\n';
            result.rows.forEach(reward => {
                message += `${reward.title} - ${reward.points_cost} баллов\n`;
            });
            bot.sendMessage(chatId, message);
        }
    } catch (error) {
        console.error('Ошибка в callback:', error);
        bot.answerCallbackQuery(query.id, { text: '❌ Ошибка' });
    }
});

// API Routes
app.get('/health', (req, res) => {
    res.json({ status: 'ok', database: pool.totalCount > 0 });
});

app.get('/api/user/:telegramId', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM users WHERE telegram_id = $1', [req.params.telegramId]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error fetching user:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

app.get('/api/rewards', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM rewards WHERE is_active = true ORDER BY points_cost');
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching rewards:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

app.get('/api/transactions/:telegramId', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT t.*, s.name as store_name 
            FROM transactions t
            LEFT JOIN stores s ON t.store_id = s.id
            JOIN users u ON t.user_id = u.id
            WHERE u.telegram_id = $1
            ORDER BY t.created_at DESC
            LIMIT 50
        `, [req.params.telegramId]);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching transactions:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Serve index.html for root
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Сервер запущен на порту ${PORT}`);
    console.log(`📱 Telegram Mini App: http://localhost:${PORT}`);
    console.log(`🤖 Telegram Bot активен`);
});
