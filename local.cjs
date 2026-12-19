const net = require('node:net')
const listen = net.Server.prototype.listen
net.Server.prototype.listen = function (port, ...args) {
  if (typeof port === 'object') return listen.call(this, {...port,host:'127.0.0.1'}, ...args)
  if (typeof args[0] === 'string') args.shift()
  return listen.call(this,port,'127.0.0.1', ...args)
}
