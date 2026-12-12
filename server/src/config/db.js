import mongoose from 'mongoose';

const DEFAULT_URI = 'mongodb://127.0.0.1:27017/skypro-library';

export const connectDB = async (uri = process.env.MONGODB_URI || DEFAULT_URI) => {
  mongoose.connection.on('error', (error) => {
    console.error('[mongo] ошибка соединения:', error.message);
  });

  await mongoose.connect(uri, {
    // если MongoDB недоступна, запрос падает быстро и превращается в 500, а не висит
    serverSelectionTimeoutMS: Number(process.env.MONGO_SERVER_SELECTION_TIMEOUT_MS) || 5000,
  });
  console.log(`[mongo] подключено к базе "${mongoose.connection.name}"`);
};

export const disconnectDB = () => mongoose.disconnect();
