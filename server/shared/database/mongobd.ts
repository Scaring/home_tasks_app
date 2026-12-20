import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI;
const databaseName = process.env.MONGODB_DB_NAME;

if (!uri) {
  throw new Error('MONGODB_URI is not configured.');
}

if (!databaseName) {
  throw new Error('MONGODB_DB_NAME is not configured.');
}

export const mongoClient = new MongoClient(uri);

export async function connectDatabase() {
  await mongoClient.connect();
  await mongoClient.db(databaseName).command({ ping: 1 });
  return mongoClient.db(databaseName);
}

export async function disconnectDatabase() {
  await mongoClient.close();
}