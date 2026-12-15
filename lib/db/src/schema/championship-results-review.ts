import { pgTable,text,integer,jsonb,timestamp,unique } from "drizzle-orm/pg-core";
export const championshipReviewRecordsTable=pgTable("sigduel_championship_review_records",{
 id:text("id").primaryKey(),orderedCardIds:jsonb("ordered_card_ids").notNull(),scoreRecords:jsonb("score_records").notNull().default({}),scoringRules:jsonb("scoring_rules").notNull(),revision:integer("revision").notNull().default(0),createdAt:timestamp("created_at",{withTimezone:true}).notNull().defaultNow(),updatedAt:timestamp("updated_at",{withTimezone:true}).notNull().defaultNow()
});
export const championshipReviewHistoryTable=pgTable("sigduel_championship_review_history",{
 id:text("id").primaryKey(),bracketId:text("bracket_id").notNull().references(()=>championshipReviewRecordsTable.id,{onDelete:"cascade"}),revision:integer("revision").notNull(),action:text("action").notNull(),matchId:text("match_id"),evidence:jsonb("evidence").notNull(),createdAt:timestamp("created_at",{withTimezone:true}).notNull().defaultNow()
},t=>[unique().on(t.bracketId,t.revision)]);
