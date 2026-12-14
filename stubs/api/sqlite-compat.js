// SQLite file adapter for local development on Node 20. Production uses node:sqlite.
const { Database } = require('node-sqlite3-wasm')
class DatabaseSync {
  constructor(filename) {
    this.connection = new Database(filename)
    this.close = () => {
      process.off('exit', this.close)
      if (this.connection.isOpen) this.connection.close()
    }
    process.once('exit', this.close)
  }
  exec(sql) {
    this.connection.exec(sql)
  }
  prepare(sql) {
    // These convenience methods also finalize statements after each operation.
    const db = this.connection
    return {
      get: (...values) => db.get(sql, values) ?? undefined,
      all: (...values) => db.all(sql, values),
      run: (...values) => db.run(sql, values)
    }
  }
}
module.exports = { DatabaseSync }
