import 'dotenv/config'
import http from 'http'
import { createApp } from './app.js'
import { config } from './config.js'
import { createWsServer } from './ws/wsHandler.js'

const app = createApp()
const server = http.createServer(app)
createWsServer(server)

server.listen(config.PORT, () => {
  console.log(`Backend running on http://localhost:${config.PORT}`)
})
