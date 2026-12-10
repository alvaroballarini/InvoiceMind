import db from "@/src";
import { usersTable } from "@/src/db/schema";

function createUser(userData: Omit<typeof usersTable.$inferInsert, 'id'>) {
  return db.insert(usersTable).values(userData);
}

export default createUser;