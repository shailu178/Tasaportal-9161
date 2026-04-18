import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const submissions = sqliteTable("submissions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  company: text("company").notNull(),
  serviceType: text("service_type").notNull(),
  message: text("message"),
  invoiceFileName: text("invoice_file_name"),
  invoiceFileKey: text("invoice_file_key"),
  invoiceFileUrl: text("invoice_file_url"),
  status: text("status").default("pending").notNull(),
  createdAt: text("created_at").default("CURRENT_TIMESTAMP").notNull(),
});
