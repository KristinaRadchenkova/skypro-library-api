#!/usr/bin/env node
'use strict';
/**
 * Мини-мок бэкенда библиотеки для прогона коллекции через newman.
 *
 * Не часть домашнего задания: нужен только чтобы доказать, что запросы
 * и тесты коллекции рабочие. Запуск: node mock_server.js [port]
 */
const http = require('node:http');

const USERS = {
  1: { id: 1, name: 'Анна Смирнова', email: 'anna@example.com', books: [] },
  2: { id: 2, name: 'Павел Орлов', email: 'pavel@example.com', books: [2] },
};

const BOOKS = {
  1: { id: 1, title: '1984', author: 'Джордж Оруэлл', year: 1949, available: true },
  2: {
    id: 2,
    title: 'Гарри Поттер и философский камень',
    author: 'Дж. К. Роулинг',
    year: 1997,
    available: false,
  },
  3: {
    id: 3,
    title: 'Преступление и наказание',
    author: 'Ф. М. Достоевский',
    year: 1866,
    available: true,
  },
};

const USER_RE = /^\/users\/(\d+)$/;
const USER_BOOKS_RE = /^\/users\/(\d+)\/books$/;
const USER_BOOK_RE = /^\/users\/(\d+)\/books\/(\d+)$/;
const BOOK_RE = /^\/books\/(\d+)$/;

const publicUser = (uid) => ({ ...USERS[uid], books: [...USERS[uid].books] });
const nextId = (store) => (Object.keys(store).length ? Math.max(...Object.keys(store).map(Number)) + 1 : 1);
const path = (req) => (new URL(req.url, 'http://localhost').pathname.replace(/\/+$/, '') || '/');

function send(res, code, payload) {
  const body = payload === undefined ? '' : JSON.stringify(payload);
  res.writeHead(code, payload === undefined
    ? { 'Content-Length': Buffer.byteLength(body) }
    : { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(body) });
  res.end(body);
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

async function route(req, res) {
  const p = path(req);

  if (req.method === 'GET') {
    if (p === '/users') return send(res, 200, Object.keys(USERS).map(Number).sort((a, b) => a - b).map(publicUser));

    let m = USER_RE.exec(p);
    if (m) {
      const uid = Number(m[1]);
      if (!USERS[uid]) return send(res, 404, { error: 'user not found' });
      return send(res, 200, publicUser(uid));
    }

    m = USER_BOOKS_RE.exec(p);
    if (m) {
      const uid = Number(m[1]);
      if (!USERS[uid]) return send(res, 404, { error: 'user not found' });
      return send(res, 200, USERS[uid].books.filter((b) => BOOKS[b]).map((b) => BOOKS[b]));
    }

    if (p === '/books') return send(res, 200, Object.keys(BOOKS).map(Number).sort((a, b) => a - b).map((i) => BOOKS[i]));

    m = BOOK_RE.exec(p);
    if (m) {
      const bid = Number(m[1]);
      if (!BOOKS[bid]) return send(res, 404, { error: 'book not found' });
      return send(res, 200, BOOKS[bid]);
    }

    return send(res, 404, { error: 'not found' });
  }

  if (req.method === 'POST') {
    if (p === '/users') {
      const data = await readJson(req);
      const uid = nextId(USERS);
      USERS[uid] = { id: uid, name: data.name || '', email: data.email || '', books: [] };
      return send(res, 201, publicUser(uid));
    }

    if (p === '/books') {
      const data = await readJson(req);
      const bid = nextId(BOOKS);
      BOOKS[bid] = {
        id: bid,
        title: data.title || '',
        author: data.author || '',
        year: data.year === undefined ? null : data.year,
        available: true,
      };
      return send(res, 201, BOOKS[bid]);
    }

    const m = USER_BOOK_RE.exec(p);
    if (m) {
      const uid = Number(m[1]);
      const bid = Number(m[2]);
      if (!USERS[uid] || !BOOKS[bid]) return send(res, 404, { error: 'user or book not found' });
      if (USERS[uid].books.includes(bid)) return send(res, 409, { error: 'book already taken' });
      if (!BOOKS[bid].available) return send(res, 409, { error: 'book is not available' });
      USERS[uid].books.push(bid);
      BOOKS[bid].available = false;
      return send(res, 201, { message: `Книга ${bid} выдана пользователю ${uid}`, user_id: uid, book_id: bid });
    }

    return send(res, 404, { error: 'not found' });
  }

  if (req.method === 'PUT') {
    let m = USER_RE.exec(p);
    if (m) {
      const uid = Number(m[1]);
      if (!USERS[uid]) return send(res, 404, { error: 'user not found' });
      const data = await readJson(req);
      USERS[uid].name = data.name === undefined ? USERS[uid].name : data.name;
      USERS[uid].email = data.email === undefined ? USERS[uid].email : data.email;
      return send(res, 200, publicUser(uid));
    }

    m = BOOK_RE.exec(p);
    if (m) {
      const bid = Number(m[1]);
      if (!BOOKS[bid]) return send(res, 404, { error: 'book not found' });
      const data = await readJson(req);
      BOOKS[bid].title = data.title === undefined ? BOOKS[bid].title : data.title;
      BOOKS[bid].author = data.author === undefined ? BOOKS[bid].author : data.author;
      BOOKS[bid].year = data.year === undefined ? BOOKS[bid].year : data.year;
      return send(res, 200, BOOKS[bid]);
    }

    return send(res, 404, { error: 'not found' });
  }

  if (req.method === 'DELETE') {
    let m = USER_BOOK_RE.exec(p);
    if (m) {
      const uid = Number(m[1]);
      const bid = Number(m[2]);
      if (!USERS[uid] || !USERS[uid].books.includes(bid)) {
        return send(res, 404, { error: 'book is not taken by this user' });
      }
      USERS[uid].books = USERS[uid].books.filter((b) => b !== bid);
      if (BOOKS[bid]) BOOKS[bid].available = true;
      return send(res, 204);
    }

    m = USER_RE.exec(p);
    if (m) {
      const uid = Number(m[1]);
      if (!USERS[uid]) return send(res, 404, { error: 'user not found' });
      delete USERS[uid];
      return send(res, 204);
    }

    m = BOOK_RE.exec(p);
    if (m) {
      const bid = Number(m[1]);
      if (!BOOKS[bid]) return send(res, 404, { error: 'book not found' });
      delete BOOKS[bid];
      return send(res, 204);
    }

    return send(res, 404, { error: 'not found' });
  }

  send(res, 405, { error: 'method not allowed' });
}

const port = Number(process.argv[2] || 3000);
http
  .createServer((req, res) => {
    route(req, res).catch((e) => send(res, 400, { error: e.message }));
  })
  .listen(port, '127.0.0.1', () => {
    console.log(`mock library API on http://localhost:${port}`);
  });
