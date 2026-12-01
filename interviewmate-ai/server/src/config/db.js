import fs from 'fs';
import net from 'net';
import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { env } from './env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const isPortReachable = (host, port, timeoutMs = 800) =>
  new Promise((resolve) => {
    const socket = net.connect({ host, port });
    const done = (reachable) => {
      socket.destroy();
      resolve(reachable);
    };
    socket.setTimeout(timeoutMs);
    socket.once('connect', () => done(true));
    socket.once('timeout', () => done(false));
    socket.once('error', () => done(false));
  });

const parseLocalMongoTarget = (mongoUri) => {
  if (!mongoUri || !mongoUri.startsWith('mongodb://')) {
    return null;
  }
  try {
    const parsed = new URL(mongoUri);
    const host = parsed.hostname;
    if (host !== '127.0.0.1' && host !== 'localhost') {
      return null;
    }
    return {
      host: '127.0.0.1',
      port: Number(parsed.port) || 27017,
    };
  } catch {
    return null;
  }
};

const ensureLocalMongoRunning = async () => {
  if (env.nodeEnv !== 'development') {
    return;
  }

  const target = parseLocalMongoTarget(env.mongoUri);
  if (!target) {
    return;
  }

  if (await isPortReachable(target.host, target.port)) {
    return;
  }

  const dbPath = path.resolve(__dirname, '../../.mongodb-data');
  fs.mkdirSync(dbPath, { recursive: true });

  console.log(`Local MongoDB not detected on port ${target.port}. Starting mongod automatically...`);

  let spawnError = null;
  const child = spawn(
    'mongod',
    ['--port', String(target.port), '--dbpath', dbPath, '--bind_ip', target.host],
    {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
    }
  );
  child.on('error', (err) => {
    spawnError = err;
  });
  child.unref();

  for (let attempt = 0; attempt < 25; attempt += 1) {
    if (spawnError) {
      throw new Error(`Failed to auto-start mongod: ${spawnError.message}`);
    }
    if (await isPortReachable(target.host, target.port, 400)) {
      return;
    }
    await sleep(300);
  }

  throw new Error(
    `Timed out waiting for auto-started mongod on ${target.host}:${target.port}`
  );
};

export const connectDB = async () => {
  await ensureLocalMongoRunning();
  const conn = await mongoose.connect(env.mongoUri);
  console.log(`MongoDB connected: ${conn.connection.host}`);
  return conn;
};
