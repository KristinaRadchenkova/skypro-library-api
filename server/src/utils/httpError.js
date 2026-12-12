/** Ошибка с HTTP-статусом: контроллеры бросают её, errorHandler превращает в JSON. */
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}
