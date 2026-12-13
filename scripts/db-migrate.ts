// Adds the Ramadan-night tables and copies real entries from the first version.
// Never changes or deletes existing data; safe to run again. Run with: npm run db:migrate
import { copyFirstVersion, ensureSchema } from "../lib/schema";
import { getNight } from "../lib/store";

async function main() {
  console.log("Database host:", new URL(process.env.DATABASE_URL ?? "").hostname.split(".")[0]);
  await ensureSchema();
  const copied = await copyFirstVersion();
  console.log(copied ? `Copied ${copied.rsvps} RSVPs and ${copied.pledges} pledges.` : "No first-version data to copy.");
  const night = await getNight("tonight");
  if (night) {
    console.log(
      `Ready: Ramadan ${night.day} of ${night.season.days} (${night.date}), confirmed ${night.confirmed}, ` +
        `pledged ${night.pledged}, short ${night.short}.`,
    );
  }
}

main().catch((err) => {
  console.error("Migration failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
