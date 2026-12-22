require('dotenv').config()
const { stdin, stdout } = require('node:process')
const { createInterface } = require('node:readline/promises')
const { Writable } = require('node:stream')
const { addAdmin, adminEmail, adminPassword } = require('../stubs/api/admin/admin-accounts')

async function main() {
  const email = adminEmail.safeParse(process.argv[2])
  if (!email.success || process.argv.length !== 3 || !stdin.isTTY) {
    throw new Error('В терминале укажите почту: npm run admin:add -- admin@example.com')
  }

  const hidden = new Writable({ write(_chunk, _encoding, done) { done() } })
  const prompts = createInterface({ input: stdin, output: hidden, terminal: true, historySize: 0 })
  const interrupt = new AbortController()
  prompts.once('SIGINT', () => interrupt.abort())
  async function ask(label) {
    stdout.write(label)
    try {
      return await prompts.question('', { signal: interrupt.signal })
    } finally {
      stdout.write('\n')
    }
  }

  try {
    const password = await ask('Пароль (12–128 символов, ввод скрыт): ')
    if (!adminPassword.safeParse(password).success) throw new Error('Введите пароль длиной от 12 до 128 символов.')
    if (password !== await ask('Повторите пароль: ')) throw new Error('Пароли не совпадают.')
    await addAdmin(email.data, password)
    console.log('Учётная запись администратора создана.')
  } finally {
    prompts.close()
  }
}

main().catch(error => {
  if (error.code === 'ABORT_ERR') return
  console.error(error.code === 'EEXIST' ? 'Администратор с такой почтой уже существует.' : error.message)
  process.exitCode = 1
})
