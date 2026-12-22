import webpack from 'webpack'
import path from 'node:path'
import { createRequire } from 'node:module'
const pkg = createRequire(import.meta.url)('../package.json')
const targets = { home: pkg.name, catalog: pkg.name + '-catalog', hotel: pkg.name + '-hotel' }
process.env.NODE_ENV = 'production'
process.env.ENTRY = path.resolve(pkg.main)
const { default: broConfig } = await import('@brojs/webpack-config')
const selected = process.argv[2]
if (selected && !Object.hasOwn(targets, selected)) throw new Error('Use home, catalog or hotel')
for (const [page, name] of Object.entries(targets)) {
  if (selected && page !== selected) continue
  const config = await broConfig()
  const version = process.env.VERSION || pkg.version
  config.entry = { index: path.resolve('src/app/entries', page + '.tsx') }
  config.output.path = path.resolve('dist/apps', name)
  config.output.publicPath = '/static/' + name + '/' + version + '/'
  config.output.uniqueName = name
  await new Promise((resolve, reject) => {
    webpack(config, (error, stats) => {
      if (error || stats.hasErrors()) return reject(error || new Error(stats.toString({ all: false, errors: true })))
      console.log(name, version, config.output.path)
      resolve()
    })
  })
}
