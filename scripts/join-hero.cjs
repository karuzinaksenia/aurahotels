// The UHD film exceeds the single-upload limit. Emit one seekable MP4
// through Webpack so visitors never need a second request at the join.
const { readFileSync } = require('node:fs')

module.exports = function joinHero(first) {
  const second = this.resourcePath.replace(/\.00$/, '.01')
  this.addDependency(second)
  return Buffer.concat([first, readFileSync(second)])
}
module.exports.raw = true
