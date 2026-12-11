import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  jsonb,
  pgSequence,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const montysLiveOrderTokenSequence = pgSequence("montys_live_order_token_seq", {
  startWith: 1000,
});

export const montysLiveOrders = pgTable(
  "montys_live_orders",
  {
    id: uuid("id").primaryKey(),
    restaurantId: text("restaurant_id").notNull(),
    tokenNumber: text("token_number").notNull().unique(),
    status: text("status").notNull(),
    revision: integer("revision").notNull().default(0),
    orderData: jsonb("order_data").notNull(),
    createdBy: text("created_by").notNull(),
    updatedBy: text("updated_by").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check(
      "montys_live_orders_status_check",
      sql`${table.status} IN ('NEW', 'PLACED', 'ACCEPTED', 'PREPARING', 'READY', 'COMPLETED', 'CANCEL_REQUESTED', 'CANCELLED')`,
    ),
    check("montys_live_orders_revision_check", sql`${table.revision} >= 0`),
    index("montys_live_orders_status_created_idx").on(table.restaurantId, table.status, table.createdAt.desc()),
  ],
);