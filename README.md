# Tarnfield submission triage

AI agents prepare each broker submission for Tarnfield Commercial Insurance, a fictional client. A person makes every decision.

**Status:** Stage 1 of 6. The database, seeded people and append-only protection are in place. The agents and screens come next.

## Run it locally

You need Node 22 and a Postgres database.

```bash
npm install
cp .env.example .env.local   # then fill in the two database settings
npm run db:migrate           # creates the tables and the seeded people
npm run dev                  # http://localhost:3000
```

## Checks

```bash
npm test
npm run lint
npm run typecheck
```

The database tests roll back everything they add.

## How decisions are protected

Decisions and the activity log can be added to, never changed. Database triggers refuse every update, delete and truncate on both tables, whatever the app does. This stops the app and its users. It does not stop someone who owns the database, because an owner can remove a trigger.
