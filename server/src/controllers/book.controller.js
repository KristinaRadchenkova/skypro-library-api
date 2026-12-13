import Book from '../models/book.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { HttpError } from '../utils/httpError.js';

const buildBookPayload = (body = {}) => {
  const payload = {
    title: body.title,
    author: body.author,
    year: body.year,
  };

  return Object.fromEntries(Object.entries(payload).filter(([, value]) => value !== undefined));
};

export const getBooks = asyncHandler(async (req, res) => {
  const books = await Book.find().sort({ _id: 1 });
  res.status(200).json(books);
});

export const getBookById = asyncHandler(async (req, res) => {
  const book = await Book.findById(req.params.id);
  if (!book) throw new HttpError(404, 'Книга не найдена');
  res.status(200).json(book);
});

export const createBook = asyncHandler(async (req, res) => {
  const book = await Book.create(buildBookPayload(req.body));
  res.status(201).json(book);
});

export const updateBook = asyncHandler(async (req, res) => {
  const book = await Book.findByIdAndUpdate(req.params.id, buildBookPayload(req.body), {
    new: true,
    runValidators: true,
    context: 'query',
  });
  if (!book) throw new HttpError(404, 'Книга не найдена');
  res.status(200).json(book);
});

export const deleteBook = asyncHandler(async (req, res) => {
  const book = await Book.findByIdAndDelete(req.params.id);
  if (!book) throw new HttpError(404, 'Книга не найдена');
  res.status(200).json(book);
});
