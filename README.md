# 🔗 URL Shortener — сервис коротких ссылок со статистикой переходов

Проектная работа по дисциплине «Frontend и Backend разработка».
Автор: **[Фамилия Имя Отчество]**, группа **[шифр группы]**.

Пользователь превращает длинный адрес в короткий, а сервис считает переходы и показывает, когда и с каких устройств, браузеров и сайтов по ссылке переходили.

## Возможности

- Регистрация и вход, авторизация по JWT, пароли хранятся только в виде хэша (bcryptjs).
- Создание коротких ссылок: случайный код из 6 символов или собственный алиас, название, срок действия.
- Просмотр, изменение, отключение и удаление своих ссылок, поиск и постраничный вывод.
- Статистика по каждой ссылке: всего переходов, график за 30 дней, устройства, браузеры, источники, последние переходы.
- Роль администратора: ссылки всех пользователей, список пользователей, общая статистика системы.
- Валидация данных на сервере и в формах, коды ответов 200, 201, 302, 400, 401, 403, 404.

## Технологии

| Часть | Технологии |
|---|---|
| Сервер | Node.js 18+, Express 5 |
| База данных | PostgreSQL, Sequelize 6 |
| Безопасность | jsonwebtoken (JWT), bcryptjs, express-validator |
| Клиент | HTML, CSS, JavaScript (fetch), без фреймворков |
| Тестирование API | Postman |

## База данных

Три связанные таблицы: `users`, `links`, `clicks`.

```mermaid
erDiagram
    users ||--o{ links : "создаёт"
    links ||--o{ clicks : "получает"
    users {
        int id PK
        string name
        string email UK
        string passwordHash
        enum role
    }
    links {
        int id PK
        text originalUrl
        string shortCode UK
        string title
        datetime expiresAt
        boolean isActive
        int userId FK
    }
    clicks {
        int id PK
        int linkId FK
        string ip
        string userAgent
        string referer
        string device
        string browser
        datetime createdAt
    }
```

При удалении пользователя удаляются его ссылки, при удалении ссылки удаляются её переходы (каскадно).

## Структура проекта

```
url-shortener/
├── index.js              # запуск сервера, подключение маршрутов
├── db.js                 # подключение к PostgreSQL
├── models/               # User, Link, Click и связи между ними
├── middleware/           # auth (JWT, роль admin), validate
├── routes/               # auth, links, admin, redirect
├── utils/                # генерация кода, разбор User-Agent
├── public/               # клиентская часть (4 страницы + 404)
├── postman/              # коллекция запросов с автотестами
└── docs/screenshots/     # скриншоты для README
```

## Установка и запуск

1. Установите [Node.js](https://nodejs.org) и PostgreSQL. В pgAdmin создайте пустую базу данных `shortener_db` (**Databases → Create → Database…**).
2. Скачайте проект и откройте папку в VS Code:
   ```bash
   git clone https://github.com/<ваш-логин>/url-shortener.git
   cd url-shortener
   ```
3. Установите зависимости:
   ```bash
   npm install
   ```
4. Создайте файл `.env` на основе `.env.example` и впишите свой пароль PostgreSQL и любой `JWT_SECRET`:
   ```bash
   copy .env.example .env      # Windows (cmd)
   cp .env.example .env        # macOS, Linux, PowerShell
   ```
5. Запустите сервер:
   ```bash
   npm start
   ```
   Таблицы создаются автоматически. В терминале появятся строки о подключении к PostgreSQL, создании администратора и запуске сервера.
6. Откройте http://localhost:3000.

**Администратор** создаётся при первом запуске из `.env`: `admin@example.com` / `admin123`.

Если сообщения об ошибках в терминале Windows отображаются «кракозябрами», выполните `chcp 65001` и запустите сервер заново.

## API

Защищённые запросы требуют заголовок `Authorization: Bearer <token>`. Ошибки возвращаются в виде `{ "error": "текст" }`.

| Метод | Путь | Доступ | Коды | Назначение |
|---|---|---|---|---|
| POST | `/api/auth/register` | все | 201, 400 | Регистрация |
| POST | `/api/auth/login` | все | 200, 400, 401 | Вход, выдача токена |
| GET | `/api/auth/me` | user | 200, 401 | Текущий пользователь |
| GET | `/api/links` | user | 200, 400, 401 | Список (`?q=`, `?page=`, `?limit=`, `?scope=all` для admin) |
| POST | `/api/links` | user | 201, 400, 401 | Создать ссылку |
| GET | `/api/links/:id` | владелец, admin | 200, 403, 404 | Карточка ссылки |
| PUT | `/api/links/:id` | владелец, admin | 200, 400, 403, 404 | Изменить ссылку |
| DELETE | `/api/links/:id` | владелец, admin | 200, 403, 404 | Удалить ссылку |
| GET | `/api/links/:id/stats` | владелец, admin | 200, 403, 404 | Статистика переходов |
| GET | `/api/admin/stats` | admin | 200, 403 | Общая статистика |
| GET | `/api/admin/users` | admin | 200, 403 | Список пользователей |
| GET | `/:code` | все | 302, 404 | Переход по короткой ссылке |

## Тестирование в Postman

1. **Import** → выберите `postman/url-shortener.postman_collection.json`.
2. Запустите сервер (`npm start`).
3. У коллекции нажмите **Run** → **Start run**. Токены и id подставляются автоматически.
4. Результат: 32 запроса и 47 автоматических проверок, все пройдены.

## Скриншоты

| Вход и регистрация | Список ссылок |
|---|---|
| ![Вход](docs/screenshots/login.png) | ![Список](docs/screenshots/links.png) |

| Статистика ссылки | Форма ссылки |
|---|---|
| ![Статистика](docs/screenshots/stats.png) | ![Форма](docs/screenshots/form.png) |

| Прогон коллекции в Postman | Таблицы в pgAdmin |
|---|---|
| ![Postman](docs/screenshots/postman.png) | ![pgAdmin](docs/screenshots/pgadmin.png) |
