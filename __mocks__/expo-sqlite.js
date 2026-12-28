// The real SQLite, from Node instead of from the phone, so that tests run the
// same SQL as the app. "Files" stay when the modules are loaded again, which is
// how a test closes and reopens the app.
const { DatabaseSync } = process.getBuiltinModule('node:sqlite');

const files = (globalThis.sqliteFiles ??= new Map());
const openNow = (globalThis.sqliteOpenNow ??= new Set());
const plan = (globalThis.sqlitePlan ??= { fail: null });

/** Lets every statement fail that matches, for example /INSERT INTO cards/. */
const check = (source) => {
  if (plan.fail?.test(source)) throw new Error('database or disk is full');
};

class Database {
  constructor(name) {
    this.name = name;
    this.file = files.get(name);
    openNow.add(name);
  }
  async execAsync(source) {
    check(source);
    this.file.exec(source);
  }
  async runAsync(source, ...values) {
    check(source);
    const { changes, lastInsertRowid } = this.file
      .prepare(source)
      .run(...values.flat());
    return { changes: Number(changes), lastInsertRowId: lastInsertRowid };
  }
  async getAllAsync(source, ...values) {
    check(source);
    return this.file
      .prepare(source)
      .all(...values.flat())
      .map((row) => ({ ...row }));
  }
  async getFirstAsync(source, ...values) {
    return (await this.getAllAsync(source, ...values))[0] ?? null;
  }
  async closeAsync() {
    openNow.delete(this.name);
  }
}

module.exports = {
  openDatabaseAsync: async (name) => {
    check(`OPEN ${name}`);
    if (!files.has(name))
      files.set(
        name,
        // Off until asked for, as on the phone.
        new DatabaseSync(':memory:', { enableForeignKeyConstraints: false }),
      );
    return new Database(name);
  },
  deleteDatabaseAsync: async (name) => {
    if (openNow.has(name)) throw new Error('Unable to delete an open database');
    files.delete(name);
  },
  // Only for tests.
  phone: {
    files,
    failOn: (pattern) => (plan.fail = pattern),
    /** The app was closed: nothing is open any more, the files stay. */
    closeApp: () => openNow.clear(),
    wipe: () => {
      files.clear();
      openNow.clear();
      plan.fail = null;
    },
  },
};
