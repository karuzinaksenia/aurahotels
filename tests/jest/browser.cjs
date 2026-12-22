const { TestEnvironment } = require('jest-environment-jsdom')
const { TextDecoder, TextEncoder } = require('node:util')

module.exports = class Browser extends TestEnvironment {
  async setup() {
    await super.setup()
    // Real Web API types, including matching signals. No test can reach a remote host.
    Object.assign(this.global, { Request, Response, Headers, AbortController, AbortSignal,
      TextEncoder, TextDecoder, structuredClone, fetch: request => this.global.serve(request) })
  }
}
