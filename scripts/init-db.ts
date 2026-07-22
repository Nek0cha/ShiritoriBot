import { getDb } from "../src/db/connection";
import { initSchema } from "../src/db/schema";

const db = getDb();
initSchema(db);
console.log("DB schema initialized.");
