import 'dotenv/config';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';

const PORT = Number(process.env.PORT) || 3005;
const HOST = process.env.HOST || '127.0.0.1';

// ошибки вне обработчика запросов не должны ронять процесс молча
process.on('unhandledRejection', (reason) => {
  console.error('[server] unhandledRejection:', reason);
});

const start = async () => {
  await connectDB();

  createApp().listen(PORT, HOST, () => {
    console.log(`[server] REST API доступно по адресу http://${HOST}:${PORT}`);
  });
};

start().catch((error) => {
  console.error('[server] не удалось запустить сервер:', error.message);
  process.exit(1);
});
