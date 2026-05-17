import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const subAdminsTable = pgTable("sub_admins", {
  id:          serial("id").primaryKey(),
  name:        text("name").notNull(),
  phone:       text("phone").notNull().unique(),
  password:    text("password").notNull(),
  permissions: text("permissions").notNull().default("{}"),
  createdAt:   timestamp("created_at").defaultNow().notNull(),
});

export type SubAdmin = typeof subAdminsTable.$inferSelect;
