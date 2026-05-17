import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const bookingsTable = pgTable("bookings", {
  id:            serial("id").primaryKey(),
  userPhone:     text("user_phone").notNull(),
  userName:      text("user_name").notNull(),
  date:          text("date").notNull(),
  time:          text("time").notNull(),
  endTime:       text("end_time").notNull(),
  team1:         text("team1").notNull(),
  team2:         text("team2").notNull(),
  paymentMethod: text("payment_method").notNull(),
  invoiceNumber: text("invoice_number"),
  status:           text("status").notNull().default("pending"),
  rejectionReason:  text("rejection_reason"),
  amount:           text("amount"),
  currency:         text("currency"),
  paymentStatus:    text("payment_status"),
  paidAmount:       text("paid_amount"),
  remainingAmount:  text("remaining_amount"),
  createdAt:        timestamp("created_at").defaultNow().notNull(),
});

export type Booking = typeof bookingsTable.$inferSelect;
