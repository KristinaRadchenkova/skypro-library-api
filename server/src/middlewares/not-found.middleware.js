/** Несуществующий роут: 404 и JSON, как требует ТЗ. */
export const notFound = (req, res) => {
  res.status(404).json({
    status: 'error',
    message: `Роут ${req.method} ${req.originalUrl} не найден`,
  });
};
