// Export your models here. Add one export per file
// export * from "./posts";
//
// Each model/table should ideally be split into different files.
// Each model/table should define a Drizzle table, insert schema, and types:
//
//   import { pgTable, text, serial } from "drizzle-orm/pg-core";
//   import { createInsertSchema } from "drizzle-zod";
//   import { z } from "zod/v4";
//
//   export const postsTable = pgTable("posts", {
//     id: serial("id").primaryKey(),
//     title: text("title").notNull(),
//   });
//
//   export const insertPostSchema = createInsertSchema(postsTable).omit({ id: true });
//   export type InsertPost = z.infer<typeof insertPostSchema>;
//   export type Post = typeof postsTable.$inferSelect;

export * from "./contestants";
export * from "./move-cards";
export * from "./studio-reels";
export * from "./move-submissions";
export * from "./showdowns";
export * from "./contest-results";
export * from "./contest-result-history";
export * from "./contest-result-email-settings";
export * from "./creator-motion-orders";
export * from "./studio-login-attempts";
export * from "./studio-reference-clips";

export { promotersTable, promoterCommissionsTable, recruitmentOrganizationsTable, recruitmentStaffTable } from "./promoters";

export * from "./organization-cash";

export * from "./still-card-voting";

export * from "./championship-results-review";
