// Telegram WebApp initialization
const tg = window.Telegram.WebApp;
tg.expand();
tg.ready();

let userData = null;

// Initialize app
async function init() {
    try {
        console.log('Инициализация приложения...');
        
        // Get Telegram user data
        const initData = tg.initDataUnsafe;
        console.log('Telegram initData:', initData);
        
        if (!initData || !initData.user) {
            throw new Error('Не удалось получить данные пользователя Telegram');
        }

        userData = initData.user;
        console.log('User data:', userData);

        // Update UI with user info
        document.getElementById('username').textContent = userData.first_name || userData.username || 'Пользователь';

        // Load user data from server
        await loadUserData();
        await loadRewards();
        await loadTransactions();

        // Generate QR code
        generateQRCode();

        // Show content
        document.getElementById('loading').style.display = 'none';
        document.getElementById('content').style.display = 'block';

    } catch (error) {
        console.error('Ошибка инициализации:', error);
        showError(error.message);
    }
}

async function loadUserData() {
    try {
        const response = await fetch(`/api/user/${userData.id}`);
        if (!response.ok) {
            throw new Error('Не удалось загрузить данные пользователя');
        }
        const user = await response.json();
        document.getElementById('points').textContent = user.points || 0;
    } catch (error) {
        console.error('Ошибка загрузки пользователя:', error);
        // If user doesn't exist, that's OK - they'll be created on first /start
        document.getElementById('points').textContent = 0;
    }
}

async function loadRewards() {
    try {
        const response = await fetch('/api/rewards');
        if (!response.ok) {
            throw new Error('Не удалось загрузить награды');
        }
        const rewards = await response.json();
        
        const rewardsContainer = document.getElementById('rewards');
        rewardsContainer.innerHTML = '';

        if (rewards.length === 0) {
            rewardsContainer.innerHTML = '<p class="empty">Нет доступных наград</p>';
            return;
        }

        rewards.forEach(reward => {
            const card = document.createElement('div');
            card.className = 'reward-card';
            card.innerHTML = `
                <div class="reward-title">${reward.title}</div>
                <div class="reward-description">${reward.description || ''}</div>
                <div class="reward-cost">${reward.points_cost} баллов</div>
                <div class="reward-category">${getCategoryName(reward.category)}</div>
            `;
            rewardsContainer.appendChild(card);
        });
    } catch (error) {
        console.error('Ошибка загрузки наград:', error);
        document.getElementById('rewards').innerHTML = '<p class="error">Ошибка загрузки наград</p>';
    }
}

async function loadTransactions() {
    try {
        const response = await fetch(`/api/transactions/${userData.id}`);
        if (!response.ok) {
            throw new Error('Не удалось загрузить транзакции');
        }
        const transactions = await response.json();
        
        const transactionsContainer = document.getElementById('transactions');
        transactionsContainer.innerHTML = '';

        if (transactions.length === 0) {
            transactionsContainer.innerHTML = '<p class="empty">Нет транзакций</p>';
            document.getElementById('totalTransactions').textContent = 0;
            document.getElementById('totalEarned').textContent = 0;
            return;
        }

        // Calculate stats
        document.getElementById('totalTransactions').textContent = transactions.length;
        const totalEarned = transactions
            .filter(t => t.points > 0)
            .reduce((sum, t) => sum + t.points, 0);
        document.getElementById('totalEarned').textContent = totalEarned;

        // Show last 5 transactions
        transactions.slice(0, 5).forEach(tx => {
            const card = document.createElement('div');
            card.className = 'transaction-card';
            const date = new Date(tx.created_at).toLocaleDateString('ru-RU');
            const pointsClass = tx.points > 0 ? 'positive' : 'negative';
            card.innerHTML = `
                <div class="transaction-info">
                    <div class="transaction-type">${getTransactionTypeName(tx.type)}</div>
                    <div class="transaction-date">${date}</div>
                    ${tx.store_name ? `<div class="transaction-store">${tx.store_name}</div>` : ''}
                </div>
                <div class="transaction-points ${pointsClass}">
                    ${tx.points > 0 ? '+' : ''}${tx.points}
                </div>
            `;
            transactionsContainer.appendChild(card);
        });
    } catch (error) {
        console.error('Ошибка загрузки транзакций:', error);
        document.getElementById('transactions').innerHTML = '<p class="error">Ошибка загрузки транзакций</p>';
    }
}

function generateQRCode() {
    const qrcodeContainer = document.getElementById('qrcode');
    qrcodeContainer.innerHTML = '';
    new QRCode(qrcodeContainer, {
        text: `VAPE_USER_${userData.id}`,
        width: 200,
        height: 200,
        colorDark: "#000000",
        colorLight: "#ffffff",
        correctLevel: QRCode.CorrectLevel.H
    });
}

function getCategoryName(category) {
    const categories = {
        'discount': '💰 Скидка',
        'gift': '🎁 Подарок',
        'merchandise': '👕 Мерч'
    };
    return categories[category] || category;
}

function getTransactionTypeName(type) {
    const types = {
        'purchase': '🛒 Покупка',
        'device_return': '♻️ Сдача устройства',
        'reward_exchange': '🎁 Обмен награды'
    };
    return types[type] || type;
}

function showError(message) {
    document.getElementById('loading').style.display = 'none';
    document.getElementById('content').style.display = 'none';
    document.getElementById('error').style.display = 'block';
    document.getElementById('errorText').textContent = message;
}

// Start app
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
