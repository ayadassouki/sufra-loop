// Creates the tables and loads the sample data. Run with: npm run db:setup
import { resetDemo, SAMPLE } from "../lib/seed";

resetDemo()
  .then(() => {
    console.log(`Database ready: ${SAMPLE.mosqueName}, tonight reset to the sample data (short 40).`);
  })
  .catch((err) => {
    console.error("Database setup failed:", err instanceof Error ? err.message : err);
    process.exit(1);
  });
