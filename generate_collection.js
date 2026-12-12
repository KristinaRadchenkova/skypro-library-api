#!/usr/bin/env node
'use strict';
/**
 * Генератор Postman-коллекции 'Skypro Library API'.
 * Запуск: node generate_collection.js
 */
const fs = require('node:fs');
const path = require('node:path');

const OUT_DIR = __dirname;
// фиксированный id, чтобы повторная генерация давала побайтово тот же файл
const POSTMAN_ID = 'ada01964-4180-4023-a1d7-3a35cecc6bb7';

function url(raw) {
  const [host, ...segments] = raw.split('/');
  return { raw, host: [host], path: segments };
}

function req(name, method, rawUrl, description, tests, body) {
  const item = {
    name,
    event: [
      {
        listen: 'test',
        script: { exec: tests.trim().split('\n'), type: 'text/javascript' },
      },
    ],
    request: { method, header: [], url: url(rawUrl), description },
    response: [],
  };
  if (body) {
    item.request.header = [{ key: 'Content-Type', value: 'application/json' }];
    item.request.body = {
      mode: 'raw',
      raw: JSON.stringify(body, null, 2),
      options: { raw: { language: 'json' } },
    };
  }
  return item;
}

// ---------------------------------------------------------------- USERS ----

const usersAll = `
pm.test('Статус 200 OK', function () {
    pm.response.to.have.status(200);
});

pm.test('Ответ - массив пользователей', function () {
    const users = pm.response.json();
    pm.expect(users).to.be.an('array');
    pm.expect(users).to.not.be.empty;
});

pm.test('Элемент массива содержит поля id, name, email, books', function () {
    const user = pm.response.json()[0];
    pm.expect(user).to.include.keys('id', 'name', 'email', 'books');
    pm.expect(user.id).to.be.a('number');
    pm.expect(user.name).to.be.a('string');
    pm.expect(user.email).to.be.a('string');
    pm.expect(user.books).to.be.an('array');
});
`;

const usersCreate = `
pm.test('Статус 201 Created', function () {
    pm.response.to.have.status(201);
});

pm.test('Ответ содержит созданного пользователя с id', function () {
    const user = pm.response.json();
    pm.expect(user).to.include.keys('id', 'name', 'email');
    pm.expect(user.id).to.exist;
});

pm.test('Значения name и email совпадают с отправленными', function () {
    const user = pm.response.json();
    const sent = JSON.parse(pm.request.body.raw);
    pm.expect(user.name).to.eql(sent.name);
    pm.expect(user.email).to.eql(sent.email);
});
`;

const usersGet = `
pm.test('Статус 200 OK', function () {
    pm.response.to.have.status(200);
});

pm.test('Возвращён пользователь с запрошенным id', function () {
    const user = pm.response.json();
    pm.expect(user).to.include.keys('id', 'name', 'email', 'books');
    pm.expect(String(user.id)).to.eql(pm.collectionVariables.get('user_id'));
});

pm.test('Список взятых книг - массив', function () {
    pm.expect(pm.response.json().books).to.be.an('array');
});
`;

const usersUpdate = `
pm.test('Статус 200 OK', function () {
    pm.response.to.have.status(200);
});

pm.test('Поля пользователя обновлены', function () {
    const user = pm.response.json();
    const sent = JSON.parse(pm.request.body.raw);
    pm.expect(String(user.id)).to.eql(pm.collectionVariables.get('user_id'));
    pm.expect(user.name).to.eql(sent.name);
    pm.expect(user.email).to.eql(sent.email);
});
`;

const usersDelete = `
pm.test('Статус 204 No Content', function () {
    pm.response.to.have.status(204);
});

pm.test('Тело ответа пустое', function () {
    pm.expect(pm.response.text()).to.be.empty;
});
`;

const userBooks = `
pm.test('Статус 200 OK', function () {
    pm.response.to.have.status(200);
});

pm.test('Ответ - массив книг пользователя', function () {
    const books = pm.response.json();
    pm.expect(books).to.be.an('array');
});

pm.test('Каждая книга содержит поля id, title, author', function () {
    pm.response.json().forEach(function (book) {
        pm.expect(book).to.include.keys('id', 'title', 'author');
    });
});
`;

const userTakeBook = `
pm.test('Статус 201 Created', function () {
    pm.response.to.have.status(201);
});

pm.test('В ответе подтверждение выдачи книги', function () {
    const body = pm.response.json();
    pm.expect(body).to.have.property('message');
    pm.expect(String(body.user_id)).to.eql(pm.collectionVariables.get('user_id'));
    pm.expect(String(body.book_id)).to.eql(pm.collectionVariables.get('book_id'));
});
`;

const userReturnBook = `
pm.test('Статус 204 No Content', function () {
    pm.response.to.have.status(204);
});

pm.test('Тело ответа пустое', function () {
    pm.expect(pm.response.text()).to.be.empty;
});
`;

// ---------------------------------------------------------------- BOOKS ----

const booksAll = `
pm.test('Статус 200 OK', function () {
    pm.response.to.have.status(200);
});

pm.test('Ответ - массив книг', function () {
    const books = pm.response.json();
    pm.expect(books).to.be.an('array');
    pm.expect(books).to.not.be.empty;
});

pm.test('Элемент массива содержит поля id, title, author, year', function () {
    const book = pm.response.json()[0];
    pm.expect(book).to.include.keys('id', 'title', 'author', 'year');
    pm.expect(book.id).to.be.a('number');
    pm.expect(book.title).to.be.a('string');
    pm.expect(book.author).to.be.a('string');
    pm.expect(book.year).to.be.a('number');
});
`;

const booksCreate = `
pm.test('Статус 201 Created', function () {
    pm.response.to.have.status(201);
});

pm.test('Ответ содержит созданную книгу с id', function () {
    const book = pm.response.json();
    pm.expect(book).to.include.keys('id', 'title', 'author', 'year');
    pm.expect(book.id).to.exist;
});

pm.test('Значения title, author и year совпадают с отправленными', function () {
    const book = pm.response.json();
    const sent = JSON.parse(pm.request.body.raw);
    pm.expect(book.title).to.eql(sent.title);
    pm.expect(book.author).to.eql(sent.author);
    pm.expect(book.year).to.eql(sent.year);
});
`;

const booksGet = `
pm.test('Статус 200 OK', function () {
    pm.response.to.have.status(200);
});

pm.test('Возвращена книга с запрошенным id', function () {
    const book = pm.response.json();
    pm.expect(book).to.include.keys('id', 'title', 'author', 'year');
    pm.expect(String(book.id)).to.eql(pm.collectionVariables.get('book_id'));
});

pm.test('У книги есть признак доступности', function () {
    pm.expect(pm.response.json()).to.have.property('available');
});
`;

const booksUpdate = `
pm.test('Статус 200 OK', function () {
    pm.response.to.have.status(200);
});

pm.test('Поля книги обновлены', function () {
    const book = pm.response.json();
    const sent = JSON.parse(pm.request.body.raw);
    pm.expect(String(book.id)).to.eql(pm.collectionVariables.get('book_id'));
    pm.expect(book.title).to.eql(sent.title);
    pm.expect(book.author).to.eql(sent.author);
    pm.expect(book.year).to.eql(sent.year);
});
`;

const booksDelete = `
pm.test('Статус 204 No Content', function () {
    pm.response.to.have.status(204);
});

pm.test('Тело ответа пустое', function () {
    pm.expect(pm.response.text()).to.be.empty;
});
`;

const collection = {
  info: {
    _postman_id: POSTMAN_ID,
    name: 'Skypro Library API',
    description:
      'REST API библиотеки: читатели (users) и книги (books).\n\n' +
      'Возможности: CRUD для пользователей и книг, просмотр взятых книг ' +
      'пользователя, выдача книги читателю и возврат книги.\n\n' +
      'Переменные коллекции:\n' +
      '- {{api_url}} - адрес сервера, по умолчанию http://localhost:3000\n' +
      '- {{user_id}} - id пользователя (значение 1)\n' +
      '- {{book_id}} - id книги (значение 1)\n\n' +
      'Глаголов в URL нет, действия выражаются HTTP-методами. ' +
      'В каждом запросе есть тесты (статус-код и структура ответа).',
    schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
  },
  item: [
    {
      name: 'USERS',
      description: 'Операции над читателями и их списком книг.',
      item: [
        req(
          'Получить всех пользователей',
          'GET',
          '{{api_url}}/users',
          'Возвращает список всех читателей библиотеки.\n\n' +
            'Ответ: 200, массив объектов {id, name, email, books}.',
          usersAll,
        ),
        req(
          'Добавить пользователя',
          'POST',
          '{{api_url}}/users',
          'Создаёт нового читателя.\n\nТело: {name, email}.\nОтвет: 201, созданный объект с id.',
          usersCreate,
          { name: 'Иван Петров', email: 'ivan.petrov@example.com' },
        ),
        req(
          'Получить пользователя по id',
          'GET',
          '{{api_url}}/users/{{user_id}}',
          'Возвращает читателя по идентификатору {{user_id}} ' +
            'вместе со списком взятых книг.\n\nОтвет: 200 или 404, если не найден.',
          usersGet,
        ),
        req(
          'Редактировать пользователя',
          'PUT',
          '{{api_url}}/users/{{user_id}}',
          'Полностью обновляет данные читателя {{user_id}}.\n\n' +
            'Тело: {name, email}.\nОтвет: 200, обновлённый объект.',
          usersUpdate,
          { name: 'Иван Петров-Сидоров', email: 'ivan.new@example.com' },
        ),
        req(
          'Получить книги пользователя',
          'GET',
          '{{api_url}}/users/{{user_id}}/books',
          'Возвращает список книг, которые читатель {{user_id}} взял.\n\n' +
            'Ответ: 200, массив объектов {id, title, author, year}.',
          userBooks,
        ),
        req(
          'Выдать книгу пользователю',
          'POST',
          '{{api_url}}/users/{{user_id}}/books/{{book_id}}',
          'Читатель {{user_id}} берёт книгу {{book_id}}.\n\n' +
            'Ответ: 201, {message, user_id, book_id}. ' +
            'Ошибки: 404 - пользователь или книга не найдены, ' +
            '409 - книга уже выдана.',
          userTakeBook,
        ),
        req(
          'Вернуть книгу в библиотеку',
          'DELETE',
          '{{api_url}}/users/{{user_id}}/books/{{book_id}}',
          'Читатель {{user_id}} возвращает книгу {{book_id}}.\n\n' +
            'Ответ: 204 без тела. Ошибка: 404 - книга не числится за читателем.',
          userReturnBook,
        ),
        req(
          'Удалить пользователя',
          'DELETE',
          '{{api_url}}/users/{{user_id}}',
          'Удаляет читателя {{user_id}}.\n\nОтвет: 204 без тела. Ошибка: 404.',
          usersDelete,
        ),
      ],
    },
    {
      name: 'BOOKS',
      description: 'Операции над книгами библиотеки.',
      item: [
        req(
          'Получить все книги',
          'GET',
          '{{api_url}}/books',
          'Возвращает список всех книг.\n\n' +
            'Ответ: 200, массив объектов {id, title, author, year, available}.',
          booksAll,
        ),
        req(
          'Добавить книгу',
          'POST',
          '{{api_url}}/books',
          'Добавляет книгу в библиотеку.\n\n' +
            'Тело: {title, author, year}.\nОтвет: 201, созданный объект с id.',
          booksCreate,
          { title: 'Мастер и Маргарита', author: 'Михаил Булгаков', year: 1967 },
        ),
        req(
          'Получить книгу по id',
          'GET',
          '{{api_url}}/books/{{book_id}}',
          'Возвращает книгу по идентификатору {{book_id}}.\n\n' +
            'Ответ: 200 или 404, если не найдена.',
          booksGet,
        ),
        req(
          'Редактировать книгу',
          'PUT',
          '{{api_url}}/books/{{book_id}}',
          'Полностью обновляет данные книги {{book_id}}.\n\n' +
            'Тело: {title, author, year}.\nОтвет: 200, обновлённый объект.',
          booksUpdate,
          { title: 'Мастер и Маргарита (2-е изд.)', author: 'М. А. Булгаков', year: 1973 },
        ),
        req(
          'Удалить книгу',
          'DELETE',
          '{{api_url}}/books/{{book_id}}',
          'Удаляет книгу {{book_id}} из библиотеки.\n\n' +
            'Ответ: 204 без тела. Ошибка: 404.',
          booksDelete,
        ),
      ],
    },
  ],
  variable: [
    { key: 'api_url', value: 'http://localhost:3000', type: 'string' },
    { key: 'user_id', value: '1', type: 'string' },
    { key: 'book_id', value: '1', type: 'string' },
  ],
};

const out = path.join(OUT_DIR, 'Skypro Library API.postman_collection.json');
fs.writeFileSync(out, JSON.stringify(collection, null, 2) + '\n', 'utf8');
console.log('written:', out);
console.log('requests:', collection.item.reduce((n, f) => n + f.item.length, 0));
console.log('bytes:', fs.statSync(out).size);
