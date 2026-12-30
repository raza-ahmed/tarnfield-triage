import { connection } from "next/server";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";

// Stage 1 placeholder. It proves the live site can read the database.
// The inbox replaces it in Stage 4.
export default async function Home() {
  await connection();
  const people = await loadPeople();

  return (
    <main>
      <h1>Tarnfield submission triage</h1>
      {people ? (
        <>
          <p>The database is connected. Seeded people:</p>
          <ul>
            {people.map((person) => (
              <li key={person.id}>
                {person.name}, {person.role.replaceAll("_", " ")}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p>The database is not connected yet.</p>
      )}
    </main>
  );
}

async function loadPeople() {
  try {
    return await db.select().from(users).orderBy(users.role);
  } catch (error) {
    console.error("Could not read the database", error);
    return null;
  }
}
