import 'dotenv/config'
import http from 'http'
import { createApp } from './app.js'
import { config } from './config.js'

const app = createApp()
const server = http.createServer(app)

server.listen(config.PORT, () => {
  console.log(`Backend running on http://localhost:${config.PORT}`)
})
