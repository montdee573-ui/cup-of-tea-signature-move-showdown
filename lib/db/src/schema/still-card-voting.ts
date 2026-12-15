import { sql } from "drizzle-orm";
import { pgTable, text, timestamp, index, uniqueIndex, primaryKey, check } from "drizzle-orm/pg-core";

export const stillCardsTable = pgTable("sigduel_still_cards", {
  id: text("id").primaryKey(),
  displayName: text("display_name").notNull(),
  moveName: text("move_name").notNull(),
  sport: text("sport").notNull(),
  division: text("division").notNull(),
  status: text("status").notNull().default("pending"),
  consentAt: timestamp("consent_at", { withTimezone:true }).notNull().defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
}, (t) => [index("sigduel_still_cards_status_idx").on(t.status, t.createdAt), check("sigduel_still_cards_division_check",sql`${t.division} in ('Open','Men''s','Women''s','Mixed')`), check("sigduel_still_cards_status_check",sql`${t.status} in ('pending','approved','rejected')`)]);
export const verifiedCardLikesTable = pgTable("sigduel_verified_card_likes", {
  cardId: text("card_id").notNull().references(() => stillCardsTable.id, { onDelete:"cascade" }),
  voterId: text("voter_id").notNull(),
  reviewId: text("review_id").notNull().default(sql`gen_random_uuid()::text`),
  voidedAt: timestamp("voided_at", {withTimezone:true}),
  voidReason: text("void_reason"),
  createdAt: timestamp("created_at", { withTimezone:true }).notNull().defaultNow(),
}, (t) => [primaryKey({name:"sigduel_verified_card_likes_pkey",columns:[t.cardId,t.voterId]}),uniqueIndex("sigduel_like_review_id_idx").on(t.reviewId)]);
export const votingRateEventsTable = pgTable("sigduel_voting_rate_events", {
  id: text("id").primaryKey(),
  bucket: text("bucket").notNull(),
  createdAt: timestamp("created_at", {withTimezone:true}).notNull().defaultNow(),
}, (t)=>[index("sigduel_voting_rate_idx").on(t.bucket,t.createdAt)]);
