# Skypro Library API — сервер на Express.js + MongoDB

Сервер реализует REST API библиотеки из предыдущего задания: пользователи и книги.
Данные хранятся в MongoDB, доступ — по адресу **http://127.0.0.1:3005**.

## Стек

- Node.js (ESM, `import`/`export`)
- Express 4
- Mongoose 8 (ODM для MongoDB)
- dotenv — настройки в `.env`
- cors — доступ с localhost
- nodemon — режим разработки

## Установка и запуск

```bash
cd server
npm install          # зависимости
npm run dev          # разработка: nodemon, автоперезапуск
npm start            # обычный запуск: node src/index.js
```

Сервер читает `.env` (файл уже в репозитории, секретов в нём нет):

```
HOST=127.0.0.1
PORT=3005
MONGODB_URI=mongodb://127.0.0.1:27017/skypro-library
```

MongoDB должна быть запущена локально на `27017`. Если переменные не заданы,
используются те же значения по умолчанию (`src/config/db.js`, `src/index.js`),
поэтому сервер стартует и без `.env`.

## Эндпоинты

### Пользователи

| Метод | URL | Тело | Успех |
|---|---|---|---|
| GET | `/users` | — | `200`, массив пользователей |
| POST | `/users` | `{name, surname, username}` | `201`, созданный пользователь |
| GET | `/users/:id` | — | `200`, пользователь |
| PUT / PATCH | `/users/:id` | `{name?, surname?, username?}` | `200`, изменённый пользователь |
| DELETE | `/users/:id` | — | `200`, удалённый пользователь |

### Книги

| Метод | URL | Тело | Успех |
|---|---|---|---|
| GET | `/books` | — | `200`, массив книг |
| POST | `/books` | `{title, author, year}` | `201`, созданная книга |
| GET | `/books/:id` | — | `200`, книга |
| PUT / PATCH | `/books/:id` | `{title?, author?, year?}` | `200`, изменённая книга |
| DELETE | `/books/:id` | — | `200`, удалённая книга |

Все ответы — JSON. В URL нет глаголов: действие задаёт HTTP-метод.

## Формат и валидация данных

Модель `User` (`src/models/user.model.js`):

| Поле | Тип | Ограничения |
|---|---|---|
| `name` | строка | обязательно, минимум 2 символа |
| `surname` | строка | обязательно, минимум 2 символа |
| `username` | строка | обязательно, минимум 5 символов |

Модель `Book` (`src/models/book.model.js`):

| Поле | Тип | Ограничения |
|---|---|---|
| `title` | строка | обязательно, минимум 2 символа |
| `author` | строка | обязательно, минимум 2 символа |
| `year` | число | обязательно, число, не отрицательное |

`name`/`surname` дополнительно принимаются как `firstName`/`lastName`.
Невалидные данные — `400` с перечнем нарушений в `details`.

## Ошибки

| Ситуация | Ответ |
|---|---|
| сущность не найдена (`GET/PUT/DELETE` по id) | `404` `{status, message}` |
| некорректный id (`CastError`) | `404` `{status, message, id}` |
| несуществующий роут | `404` `{status, message}` |
| невалидное тело запроса | `400` `{status, message, details}` |
| битый JSON в теле | `400` `{status, message}` |
| любая другая ошибка обработки | `500` `{status, message, details}` |

Ошибка не роняет процесс: `asyncHandler` передаёт её в `errorHandler`,
`unhandledRejection` логируется.

## CORS и логи

- `src/middlewares/cors.middleware.js` — разрешены запросы с `localhost` и
  `127.0.0.1` на любом порту (и запросы без `Origin`: curl, Postman).
- `src/middlewares/logger.middleware.js` — одна строка на запрос:
  `GET /users/65f… 200 3.1ms`, с точным `originalUrl`. Логгер подключён первым,
  поэтому в лог попадают и preflight-запросы CORS, и запросы с битым JSON.

## Структура

```
server/
├── .env                 настройки (порт, адрес Mongo)
├── .env.example         шаблон настроек
├── package.json         скрипты dev/start
└── src/
    ├── index.js         точка входа: подключение к БД и запуск сервера
    ├── app.js           сборка Express-приложения
    ├── config/
    │   └── db.js        подключение к MongoDB
    ├── models/          схемы User и Book (валидация)
    ├── controllers/     обработчики запросов для каждой сущности
    ├── routes/          маршруты /users и /books
    ├── middlewares/     cors, логирование, 404, обработка ошибок
    └── utils/           asyncHandler, HttpError
```

## Проверка работы

```bash
curl -s http://127.0.0.1:3005/users
curl -s -X POST http://127.0.0.1:3005/users \
  -H 'Content-Type: application/json' \
  -d '{"name":"Анна","surname":"Смирнова","username":"anna01"}'
curl -s http://127.0.0.1:3005/users/<id>
curl -s -X PATCH http://127.0.0.1:3005/users/<id> \
  -H 'Content-Type: application/json' -d '{"username":"anna_new"}'
curl -s -X DELETE http://127.0.0.1:3005/users/<id>
curl -s http://127.0.0.1:3005/unknown-route      # 404 JSON
```
