/** Единая точка обработки ошибок: любой ответ — JSON, процесс не падает. */
export const errorHandler = (error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (res.writableEnded) return;

  // CastError: некорректный id в URL — 404; некорректное поле в теле — 400
  if (error.name === 'CastError') {
    if (error.path === '_id') {
      return res.status(404).json({
        status: 'error',
        message: 'Сущность не найдена: некорректный id',
        id: error.value,
      });
    }

    return res.status(400).json({
      status: 'error',
      message: `Некорректное значение поля "${error.path}"`,
      details: [`Поле "${error.path}" ожидает тип ${error.kind}`],
    });
  }

  if (error.name === 'ValidationError') {
    return res.status(400).json({
      status: 'error',
      message: 'Некорректные данные',
      details: Object.values(error.errors).map((item) => item.message),
    });
  }

  if (error.name === 'SyntaxError' && error.type === 'entity.parse.failed') {
    return res.status(400).json({
      status: 'error',
      message: 'Некорректный JSON в теле запроса',
    });
  }

  if (error.name === 'HttpError') {
    return res.status(error.status).json({ status: 'error', message: error.message });
  }

  console.error('[error]', req.method, req.originalUrl, error);

  return res.status(500).json({
    status: 'error',
    message: 'Внутренняя ошибка сервера',
    details: error.message,
  });
};
