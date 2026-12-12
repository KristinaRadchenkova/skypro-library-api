/** true, если запрос пришёл с localhost или 127.0.0.1 (любой порт). */
export const isLocalOrigin = (origin) => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

export const corsOptions = {
  origin(origin, callback) {
    // запросы без Origin (curl, Postman, сервер-сервер) разрешены
    if (!origin || isLocalOrigin(origin)) return callback(null, true);
    return callback(null, false);
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};
