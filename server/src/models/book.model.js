import mongoose from 'mongoose';

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Заголовок обязателен'],
      trim: true,
      minlength: [2, 'Заголовок должен содержать не менее 2 символов'],
    },
    author: {
      type: String,
      required: [true, 'Автор обязателен'],
      trim: true,
      minlength: [2, 'Автор должен содержать не менее 2 символов'],
    },
    year: {
      type: Number,
      required: [true, 'Год выпуска обязателен'],
      validate: {
        validator: (value) => Number.isFinite(value),
        message: 'Год выпуска должен быть числом',
      },
      min: [0, 'Год выпуска не может быть отрицательным'],
    },
  },
  { timestamps: true, versionKey: false },
);

export default mongoose.model('Book', bookSchema);
