// The tests delete every row, so they must never run against the database in
// your .env. They only use one you name explicitly.
if (!process.env.TEST_DATABASE_URL) {
  throw new Error('Set TEST_DATABASE_URL to a disposable database to run the tests')
}

Object.assign(process.env, {
  DATABASE_URL: process.env.TEST_DATABASE_URL,
  JWT_SECRET: 'test-secret-at-least-16-chars',
  GOOGLE_CLIENT_ID: 'test',
  GOOGLE_CLIENT_SECRET: 'test',
  GOOGLE_CALLBACK_URL: 'http://localhost:4000/api/auth/google/callback',
  CLIENT_URL: 'http://localhost:3000',
  LIVEKIT_API_KEY: 'test',
  LIVEKIT_API_SECRET: 'test',
  LIVEKIT_WS_URL: 'wss://livekit.example',
})

export {}
