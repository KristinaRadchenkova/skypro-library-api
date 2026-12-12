#!/usr/bin/env node
'use strict';
/**
 * Переделка из Питона на JS 
 * Проверка коллекции Postman.
 * Использование: node validate_collection.js <collection.json>
 */
const fs = require('node:fs');
const path = require('node:path');

const file = path.resolve(process.argv[2] || 'Skypro Library API.postman_collection.json');
const collection = JSON.parse(fs.readFileSync(file, 'utf8'));

const errors = [];
const requests = [];

function walk(items, folder = '') {
  for (const item of items) {
    if (Array.isArray(item.item)) walk(item.item, item.name);
    else requests.push({ folder, item });
  }
}

walk(collection.item || []);

// 1. переменные
const vars = Object.fromEntries((collection.variable || []).map((v) => [v.key, String(v.value ?? '')]));
console.log('schema:', collection.info?.schema);
console.log('variables:', vars);
for (const key of ['api_url', 'user_id', 'book_id']) {
  if (!vars[key]) errors.push(`нет переменной ${key} или значение пустое`);
}

// 2. запросы, тесты, URL
const verbs = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']);
const urlWords = new Set([
  'get', 'create', 'add', 'update', 'edit', 'delete', 'remove', 'list', 'take', 'return', 'give',
]);

const methods = {};
let totalTests = 0;
console.log(`\nвсего запросов: ${requests.length}\n`);

for (const { folder, item } of requests) {
  const method = item.request.method;
  methods[method] = (methods[method] || 0) + 1;
  const raw = item.request.url.raw;
  const segs = raw.split('/').filter(Boolean);

  if (!raw.startsWith('{{api_url}}/')) errors.push(`${item.name}: URL не начинается с {{api_url}}`);

  for (const s of segs.slice(1)) {
    if (verbs.has(s.toUpperCase()) || urlWords.has(s.toLowerCase())) {
      errors.push(`${item.name}: глагол в URL -> ${s}`);
    }
    if (/^\d+$/.test(s)) errors.push(`${item.name}: захардкоженный id в URL -> ${s}`);
  }

  segs.forEach((s, i) => {
    if ((s === 'users' || s === 'books') && i + 1 < segs.length && !segs[i + 1].startsWith('{{')) {
      errors.push(`${item.name}: id не через переменную -> /${s}/${segs[i + 1]}`);
    }
  });

  const tests = (item.event || []).filter((e) => e.listen === 'test');
  const script = tests.length ? tests[0].script.exec.join('\n') : '';
  const count = (script.match(/pm\.test\(/g) || []).length;
  totalTests += count;
  if (!tests.length || count < 1) errors.push(`${item.name}: нет тестов`);
  if (!/pm\.response\.(to\.have\.status|code)/.test(script)) {
    errors.push(`${item.name}: нет проверки статус-кода`);
  }

  console.log(
    `[${folder}/${method}] ${raw} | тестов: ${count} | тело: ${item.request.body ? 'есть' : '-'}`,
  );
}

// 3. набор обязательных операций
const required = [
  ['GET', '{{api_url}}/users'],
  ['GET', '{{api_url}}/users/{{user_id}}'],
  ['POST', '{{api_url}}/users'],
  ['PUT', '{{api_url}}/users/{{user_id}}'],
  ['DELETE', '{{api_url}}/users/{{user_id}}'],
  ['GET', '{{api_url}}/books'],
  ['GET', '{{api_url}}/books/{{book_id}}'],
  ['POST', '{{api_url}}/books'],
  ['PUT', '{{api_url}}/books/{{book_id}}'],
  ['DELETE', '{{api_url}}/books/{{book_id}}'],
];
const have = new Set(requests.map(({ item }) => `${item.request.method} ${item.request.url.raw}`));
for (const [m, u] of required) {
  if (!have.has(`${m} ${u}`)) errors.push(`нет обязательного запроса ${m} ${u}`);
}

console.log('\nметоды:', methods);
console.log('тестов всего:', totalTests);

if (errors.length) {
  console.log('\nОШИБКИ:');
  for (const e of errors) console.log(' -', e);
  process.exit(1);
}
console.log('\nOK: все критерии структуры выполнены');
