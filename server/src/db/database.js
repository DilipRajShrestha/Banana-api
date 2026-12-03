import fs from 'node:fs';
import path from 'node:path';
import sqlite3 from 'sqlite3';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { ROLES } from '@doraemon-banana/shared';
import { config } from '../config.js';

export function createDatabase(dbPath = config.dbPath) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const rawDb = new sqlite3.Database(dbPath);

  const run = (sql, params = []) =>
    new Promise((resolve, reject) => {
      rawDb.run(sql, params, function onRun(err) {
        if (err) reject(err);
        else resolve({ lastID: this.lastID, changes: this.changes });
      });
    });

  const get = (sql, params = []) =>
    new Promise((resolve, reject) => {
      rawDb.get(sql, params, (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

  const all = (sql, params = []) =>
    new Promise((resolve, reject) => {
      rawDb.all(sql, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });

  const close = () =>
    new Promise((resolve, reject) => {
      rawDb.close((err) => {
        if (err) reject(err);
        else resolve();
      });
    });

  async function init() {
    await run('PRAGMA foreign_keys = ON;');

    await run(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE,
        password_hash TEXT,
        display_name TEXT NOT NULL,
        avatar_type TEXT NOT NULL DEFAULT 'doraemon',
        google_sub TEXT UNIQUE,
        role TEXT NOT NULL DEFAULT 'player',
        guest_token TEXT UNIQUE,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
    `);

    await run(`
      CREATE TABLE IF NOT EXISTS scores (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id TEXT NOT NULL,
        player_name TEXT NOT NULL,
        mode TEXT NOT NULL,
        score INTEGER NOT NULL,
        correct_count INTEGER NOT NULL DEFAULT 0,
        wrong_count INTEGER NOT NULL DEFAULT 0,
        best_streak INTEGER NOT NULL DEFAULT 0,
        accuracy INTEGER NOT NULL DEFAULT 0,
        grade TEXT NOT NULL DEFAULT 'D',
        avg_response_ms INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );
    `);

    await run(`
      CREATE TABLE IF NOT EXISTS telemetry_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id TEXT,
        event_type TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
    `);

    await run('CREATE INDEX IF NOT EXISTS idx_scores_mode_score ON scores(mode, score DESC);');
    await run('CREATE INDEX IF NOT EXISTS idx_telemetry_created ON telemetry_logs(created_at DESC);');

    // Seed default RBAC Admin account if missing
    const existingAdmin = await get('SELECT id FROM users WHERE email = ?', [config.adminEmail.toLowerCase()]);
    if (!existingAdmin) {
      const passwordHash = await bcrypt.hash(config.adminPassword, 10);
      await run(
        `INSERT INTO users (id, email, password_hash, display_name, avatar_type, role)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          crypto.randomUUID(),
          config.adminEmail.toLowerCase(),
          passwordHash,
          'Doraemon Chief Admin',
          'doraemon',
          ROLES.ADMIN
        ]
      );
    }
  }

  return { run, get, all, close, init };
}
