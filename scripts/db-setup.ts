// Creates or upgrades the tables, and adds the sample night only if there is no event yet.
// Never deletes or resets anything. Run with: npm run db:setup
import { getTonight, setUpDatabase } from "../lib/store";

setUpDatabase()
  .then(getTonight)
  .then((t) => {
    console.log(
      `Database ready: ${t.mosqueName} (${t.isDemo ? "demo" : "real event"}), ` +
        `expected ${t.expectedGuests}, checked in ${t.checkedIn}, short ${t.short}.`,
    );
  })
  .catch((err) => {
    console.error("Database setup failed:", err instanceof Error ? err.message : err);
    process.exit(1);
  });
