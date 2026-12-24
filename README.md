# Metaspace

A shared 2D space for the browser, in the style of Gather. Build a map, invite people, walk around it together and talk over video.

![Three people in a furnished room, with the minimap in the corner](docs/images/space.png)

- **2D world** drawn with PixiJS, with a camera, minimap and collisions
- **Space builder** for placing walls, desks, plants and doors on a grid
- **Live movement** over WebSockets. The server decides which moves are valid
- **Audio and video** through LiveKit. Everyone in a space hears everyone else
- **Sign-in** with email and password or Google

![The builder, with the same room open for editing](docs/images/builder.png)

## How it works

```
apps/frontend    Next.js app: dashboard, builder, game (PixiJS), media (LiveKit)
apps/backend     Express API, WebSocket server, Prisma and Postgres
packages/shared  Zod schemas and types used on both sides
```

The browser draws a step immediately and sends it to the server. The server checks that it is one tile away, inside the map and not blocked, then tells everyone else. If it refuses the step, it replies with the real position and the browser moves the player back.

Messages in both directions are defined once as Zod schemas in `packages/shared`, so the client and server cannot drift apart.

## Run it

You need Node 22, Postgres and a [LiveKit](https://livekit.io) project.

```bash
npm install
cp apps/backend/.env.example apps/backend/.env            # fill in
cp apps/frontend/.env.local.example apps/frontend/.env.local
npm run build --workspace packages/shared
(cd apps/backend && npx prisma migrate deploy)
npm run dev
```

The app runs on http://localhost:3000 and the API on http://localhost:4000. Google sign-in needs real OAuth credentials. Email and password works without them, as long as the variables are not empty.

## Tests

The backend tests use a real Postgres database and **delete everything in it**, so they only run against one you name:

```bash
createdb metaspace_test
export TEST_DATABASE_URL=postgresql://localhost:5432/metaspace_test
(cd apps/backend && DATABASE_URL=$TEST_DATABASE_URL npx prisma migrate deploy)
npm test
```

They cover accounts, spaces, permissions, saving maps, and the WebSocket server: joining, reconnecting, invalid moves and database failures. CI runs them on every pull request.

## Known limits

- **Audio is not based on distance.** Fading people out as they walk away is the next feature to build.
- Rooms live in one server process, so a second instance would not see the first one's players.
- If a map is edited while people are in it, the server checks collisions against the old map until the room empties.
- Login attempts are not rate limited.
- The frontend has no automated tests.

## License

MIT. See [LICENSE](LICENSE).
