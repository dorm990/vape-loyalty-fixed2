# Vape Loyalty - Telegram Mini App

Программа лояльности для вейп-шопа в виде Telegram Mini App.

## 🚀 Быстрый старт

### 1. Настройка базы данных (Neon.tech)

1. Создайте аккаунт на https://neon.tech
2. Создайте новый проект
3. Скопируйте Connection String
4. Выполните SQL скрипт из файла `database.sql` в Neon SQL Editor

### 2. Деплой на Render.com

1. Создайте аккаунт на https://render.com
2. Подключите GitHub репозиторий
3. Создайте новый Web Service
4. Настройки:
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Instance Type: Free

5. Добавьте Environment Variables:
   ```
   NODE_ENV=production
   TELEGRAM_BOT_TOKEN=ваш_токен_бота
   DATABASE_URL=postgresql://...
   ```

### 3. Настройка Telegram бота

1. Найдите @BotFather в Telegram
2. Отправьте `/mybots`
3. Выберите вашего бота
4. Bot Settings → Menu Button → Edit menu button URL
5. Вставьте URL вашего приложения на Render

## 📋 Environment Variables

- `NODE_ENV` - production
- `PORT` - 3000 (или автоматически от Render)
- `TELEGRAM_BOT_TOKEN` - токен от BotFather
- `DATABASE_URL` - строка подключения к PostgreSQL
- `WEB_APP_URL` - URL вашего приложения (опционально)

## 🗄️ База данных

Структура БД описана в файле `database.sql`.

Основные таблицы:
- `users` - пользователи
- `stores` - магазины
- `rewards` - награды
- `transactions` - транзакции (начисления/списания баллов)
- `devices` - сданные устройства

## 📱 Функции

- ✅ Просмотр баланса баллов
- ✅ QR-код для идентификации в магазине
- ✅ Каталог наград
- ✅ История транзакций
- ✅ Статистика

## 🛠️ Технологии

- Node.js + Express
- PostgreSQL (через Neon.tech)
- node-telegram-bot-api
- Telegram Mini Apps API

## 📄 Лицензия

MIT
