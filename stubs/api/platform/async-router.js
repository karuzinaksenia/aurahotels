// Forward rejected promises to the Express 4 error middleware.
const { Router } = require('express')
module.exports = function asyncRouter() {
  const router = Router()
  for (const method of ['get', 'put', 'delete', 'post', 'use']) {
    const register = router[method].bind(router)
    router[method] = (...args) => register(...args.map(handler =>
      typeof handler !== 'function' ? handler : (req, res, next) => {
        Promise.resolve(handler(req, res, next)).catch(next)
      }))
  }
  return router
}
