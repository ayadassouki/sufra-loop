/** Points the app at the test database, and refuses anything else: the tests wipe their tables. */
const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error("TEST_DATABASE_URL is not set. Add it to .env.test.local.");
if (new URL(url).pathname !== "/sufra_test") {
  throw new Error('Tests wipe their database, so it must be a separate one named "sufra_test".');
}
process.env.DATABASE_URL = url;
process.env.ORGANIZER_PASSCODE = "test-only-passcode";
