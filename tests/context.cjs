// Webpack require.context analogue for local assets and optional feature entries.
const fs = require('node:fs')
const path = require('node:path')
module.exports = (dir, root, recursive, pattern) => {
  const base = path.resolve(dir, root)
  const lookup = key => require(path.join(base, key))
  lookup.keys = () => fs.readdirSync(base, { recursive })
    .map(name => './' + name.split(path.sep).join('/')).filter(key => pattern.test(key))
  return lookup
}
