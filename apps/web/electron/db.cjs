const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

/**
 * Simple KV storage on top of SQLite.
 *
 * Keys are the same as your previous localStorage keys:
 * - vnl_leagues, vnl_referees, vnl_users, vnl_language, matchday_*, ...
 */
class KVDatabase {
  /** @param {string} dbPath */
  constructor(dbPath) {
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    this.db = new Database(dbPath);

    // Better reliability for desktop apps
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('synchronous = NORMAL');

    this.db.exec(`
      CREATE TABLE IF NOT EXISTS kv (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      );
    `);

    this.stmtGet = this.db.prepare('SELECT value FROM kv WHERE key = ?');
    this.stmtSet = this.db.prepare(
      'INSERT INTO kv(key, value, updated_at) VALUES(?, ?, ?) ' +
      'ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at'
    );
    this.stmtRemove = this.db.prepare('DELETE FROM kv WHERE key = ?');
    this.stmtClear = this.db.prepare('DELETE FROM kv');
    this.stmtKeys = this.db.prepare('SELECT key FROM kv ORDER BY key ASC');
    this.stmtLength = this.db.prepare('SELECT COUNT(1) AS n FROM kv');
  }

  /** @param {string} key @returns {string|null} */
  get(key) {
    const row = this.stmtGet.get(key);
    return row ? row.value : null;
  }

  /** @param {string} key @param {string} value */
  set(key, value) {
    const now = Date.now();
    this.stmtSet.run(key, value, now);
  }

  /** @param {string} key */
  remove(key) {
    this.stmtRemove.run(key);
  }

  clear() {
    this.stmtClear.run();
  }

  /** @returns {string[]} */
  keys() {
    return this.stmtKeys.all().map(r => r.key);
  }

  /** @returns {number} */
  length() {
    const row = this.stmtLength.get();
    return row ? Number(row.n) : 0;
  }

  /** @param {number} index @returns {string|null} */
  key(index) {
    const ks = this.keys();
    return (index >= 0 && index < ks.length) ? ks[index] : null;
  }
}

module.exports = { KVDatabase };
