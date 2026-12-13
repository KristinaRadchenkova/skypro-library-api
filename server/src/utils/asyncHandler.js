/** Обёртка для async-контроллеров: ошибки уходят в errorHandler, а не в unhandled rejection. */
export const asyncHandler = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);
