const { mkdirSync, readFileSync, renameSync, writeFileSync } = require('node:fs')
const { resolve } = require('node:path')

function collection(name) {
  const directory = resolve(process.env.AURA_DATA_DIR || resolve(__dirname, '../../.aura-data'))
  const path = resolve(directory, name + '.json')

  function read() {
    try {
      return JSON.parse(readFileSync(path, 'utf8'))
    } catch (error) {
      if (error.code === 'ENOENT') return []
      throw error
    }
  }

  function write(entries) {
    mkdirSync(directory, { recursive: true, mode: 0o700 })
    const temporary = path + '.tmp'
    writeFileSync(temporary, JSON.stringify(entries), { mode: 0o600 })
    renameSync(temporary, path)
  }

  return { read, write }
}

module.exports = { collection }
