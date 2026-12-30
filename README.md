# Tarnfield submission triage

AI agents prepare each broker submission for Tarnfield Commercial Insurance, a fictional client. A person makes every decision.

**Status:** Stage 2 of 6. The database, the guide rules and the eight sample submissions are in place. The agents and screens come next.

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

The database tests need the database settings above. They roll back everything they add.

## Rules

Plain code checks the appetite guide, adds up the locations, and works out who can decide. No AI is involved, so the same facts always give the same result.

- [guide/v1.json](guide/v1.json) holds the accepted lists, the limits and the wording of each rule.
- [lib/rules/](lib/rules/) holds the checks. `assess.ts` puts them together.

## Sample submissions

[samples/](samples/) has eight broker submissions, each with an email and real PDF or Excel files. All people, companies and addresses are fictional.

[samples/expected.json](samples/expected.json) lists every value in them, where it appears, and the result the rules should give. The tests check it against the files.

To write the files again, run `npm run samples`.

## How decisions are protected

Decisions and the activity log can be added to, never changed. Database triggers refuse every update, delete and truncate on both tables, whatever the app does. This stops the app and its users. It does not stop someone who owns the database, because an owner can remove a trigger.
