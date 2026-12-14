require('dotenv').config()
const { adminEmail, invite } = require('../stubs/api/admin-accounts')
const email = adminEmail.safeParse(process.argv[2])
if (!email.success || process.argv.length !== 3) {
  console.error('npm run admin:invite -- admin@example.com')
  process.exitCode = 1
} else {
  console.log('Одноразовый код на 24 часа для ' + email.data + '\n' + invite(email.data))
}
