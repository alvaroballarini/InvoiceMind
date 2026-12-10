import { sql } from "drizzle-orm";
import {
  integer,
  pgTable,
  varchar,
  uuid,
  timestamp,
  text,
} from "drizzle-orm/pg-core";

export const usersTable = pgTable("users", {
  name: varchar({ length: 255 }).notNull(),
  email: varchar({ length: 255 }).notNull().unique(),
  password: varchar({ length: 255 }).notNull(),

  id: uuid().primaryKey().defaultRandom(),
  createdAt: timestamp({
    withTimezone: true,
    mode: "date",
  })
    .notNull()
    .defaultNow(),
  productTourSeenAt: integer().notNull().default(0),
});

export const sessionsTable = pgTable("sessions", {
  token: varchar({ length: 255 }).notNull().unique(),
  userId: uuid()
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  id: uuid("id").defaultRandom().primaryKey(),

  createdAt: timestamp({
    withTimezone: true,
    mode: "date",
  }).notNull().defaultNow(),

  userAgent: text().notNull(),
  
  expiresAt: timestamp({
    withTimezone: true,
    mode: "date",
  })
    .notNull()
    .default(sql`now() + interval '7 days'`),

  ip: varchar({ length: 45 }).notNull(),
});
