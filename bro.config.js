const pkg = require('./package')

module.exports = {
  apiPath: 'stubs/api',
  webpackConfig: {
    resolve: {
      // Avoid one persistent HTTP connection per preview tab on the local server.
      alias: { 'webpack-hot-middleware/client$': false }
    },
    module: {
      rules: [{ test: /\.mp4$/i, type: 'asset/resource' }]
    },
    output: {
      publicPath: `/static/${pkg.name}/${process.env.VERSION || pkg.version}/`
    }
  },
  /* use https://admin.bro-js.ru/ to create config, navigations and features */
  navigations: {
    'aurahotels.main': '/aurahotels',
    'link.aurahotels.auth': '/auth'
  },
  features: {
    'aurahotels': {
      aiConcierge: { on: true, value: 'true' }
    },
  },
  config: {
    'aurahotels.api': '/api',
    'aurahotels.contactEmail': ''
  },
  // Путь к кастомному HTML-шаблону prom-режима (оставьте undefined чтобы использовать дефолт)
  htmlTemplatePath: undefined
}
