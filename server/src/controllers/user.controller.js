import User from '../models/user.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { HttpError } from '../utils/httpError.js';

/** Принимает name/surname (основной формат) и firstName/lastName как синонимы. */
const buildUserPayload = (body = {}) => {
  const payload = {
    name: body.name ?? body.firstName,
    surname: body.surname ?? body.lastName,
    username: body.username,
  };

  return Object.fromEntries(Object.entries(payload).filter(([, value]) => value !== undefined));
};

export const getUsers = asyncHandler(async (req, res) => {
  const users = await User.find().sort({ _id: 1 });
  res.status(200).json(users);
});

export const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new HttpError(404, 'Пользователь не найден');
  res.status(200).json(user);
});

export const createUser = asyncHandler(async (req, res) => {
  const user = await User.create(buildUserPayload(req.body));
  res.status(201).json(user);
});

export const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(req.params.id, buildUserPayload(req.body), {
    new: true,
    runValidators: true,
    context: 'query',
  });
  if (!user) throw new HttpError(404, 'Пользователь не найден');
  res.status(200).json(user);
});

export const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) throw new HttpError(404, 'Пользователь не найден');
  res.status(200).json(user);
});
