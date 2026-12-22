require('dotenv').config()
const { checkModels, config, errorCode, gigaCredentials } = require('../stubs/api/ai/gigachat-client')
const { gigaDispatcher } = require('../stubs/api/ai/gigachat-tls')

async function check() {
  const dispatcher = gigaDispatcher()
  console.log('Russian Trusted Root CA · SHA-256 OK')
  try {
    if (gigaCredentials()) {
      if (!await checkModels()) {
        console.error('Указанная модель отсутствует в списке доступных. Проверьте GIGACHAT_MODEL.')
        process.exitCode = 1
      } else {
        console.log('OAuth и доступ к модели подтверждены. Запрос на генерацию не отправлялся.')
      }
      return
    }
    console.error('Ключ GIGA_AUTH не задан. Проверка только соединения без авторизации.')
    process.exitCode = 1
    await Promise.all([config.oauthUrl, config.chatUrl].map(async url => {
      const host = new URL(url).host
      try {
        const response = await fetch(url, { method: 'HEAD', dispatcher, redirect: 'error', signal: AbortSignal.timeout(10000) })
        console.log(host, 'HTTP', response.status)
      } catch (error) {
        console.error(host, errorCode(error))
      }
    }))
  } finally {
    await dispatcher.close()
  }
}
check().catch(error => {
  console.error('Проверка GigaChat не пройдена.', errorCode(error))
  process.exitCode = 1
})
