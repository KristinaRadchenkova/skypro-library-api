import { Router } from 'express';
import {
  createBook,
  deleteBook,
  getBookById,
  getBooks,
  updateBook,
} from '../controllers/book.controller.js';

const router = Router();

router.route('/').get(getBooks).post(createBook);
router.route('/:id').get(getBookById).put(updateBook).patch(updateBook).delete(deleteBook);

export default router;
