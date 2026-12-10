import db from "@/src";
import { usersTable } from "@/src/db/schema";
import { eq } from "drizzle-orm";

function findUserByEmail(email: string) {
  return db.select().from(usersTable).where(eq(usersTable.email, email));
}

export default findUserByEmail;