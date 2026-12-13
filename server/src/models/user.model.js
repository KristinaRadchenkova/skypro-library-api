import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Имя обязательно'],
      trim: true,
      minlength: [2, 'Имя должно содержать не менее 2 символов'],
    },
    surname: {
      type: String,
      required: [true, 'Фамилия обязательна'],
      trim: true,
      minlength: [2, 'Фамилия должна содержать не менее 2 символов'],
    },
    username: {
      type: String,
      required: [true, 'Username обязателен'],
      trim: true,
      minlength: [5, 'Username должен содержать не менее 5 символов'],
    },
  },
  { timestamps: true, versionKey: false },
);

export default mongoose.model('User', userSchema);
