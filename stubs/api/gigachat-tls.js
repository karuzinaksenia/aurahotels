const { X509Certificate } = require('node:crypto')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const tls = require('node:tls')
const { EnvHttpProxyAgent } = require('undici')

// Source: https://gu-st.ru/content/lending/russian_trusted_root_ca_pem.crt
const fingerprint = 'D2:6D:2D:02:31:B7:C3:9F:92:CC:73:85:12:BA:54:10:35:19:E4:40:5D:68:B5:BD:70:3E:97:88:CA:8E:CF:31'
function tlsOptions() {
  const root = new X509Certificate(readFileSync(join(__dirname, 'certs/russian-trusted-root-ca.pem')))
  if (!root.ca || root.fingerprint256 !== fingerprint || !root.verify(root.publicKey)) {
    throw new Error('Invalid Russian Trusted Root CA')
  }
  // Serialize only the checked certificate. Do not change global Node or OS trust.
  return { ca: [...(tls.getCACertificates?.('default') ?? tls.rootCertificates), root.toString()], rejectUnauthorized: true }
}

let dispatcher
function gigaDispatcher() {
  return dispatcher ??= new EnvHttpProxyAgent({ requestTls: tlsOptions() })
}

module.exports = { tlsOptions, gigaDispatcher }
