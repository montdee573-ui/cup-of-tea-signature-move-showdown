import { pgTable,text,integer,jsonb,timestamp,unique,primaryKey,foreignKey } from "drizzle-orm/pg-core";
export const championshipReviewRecordsTable=pgTable("sigduel_championship_review_records",{
 id:text("id").primaryKey(),orderedCardIds:jsonb("ordered_card_ids").notNull(),voteSource:text("vote_source").notNull().default("trial"),scoreRecords:jsonb("score_records").notNull().default({}),scoringRules:jsonb("scoring_rules").notNull(),revision:integer("revision").notNull().default(0),createdAt:timestamp("created_at",{withTimezone:true}).notNull().defaultNow(),updatedAt:timestamp("updated_at",{withTimezone:true}).notNull().defaultNow()
});
export const championshipReviewHistoryTable=pgTable("sigduel_championship_review_history",{
 id:text("id").primaryKey(),bracketId:text("bracket_id").notNull().references(()=>championshipReviewRecordsTable.id,{onDelete:"cascade"}),revision:integer("revision").notNull(),action:text("action").notNull(),matchId:text("match_id"),evidence:jsonb("evidence").notNull(),createdAt:timestamp("created_at",{withTimezone:true}).notNull().defaultNow()
},t=>[unique().on(t.bracketId,t.revision)]);

export const championshipMatchReviewTable=pgTable("sigduel_championship_match_review",{
 bracketId:text("bracket_id").notNull().references(()=>championshipReviewRecordsTable.id,{onDelete:"cascade"}),matchId:text("match_id").notNull(),leftId:text("left_id").notNull(),rightId:text("right_id").notNull(),status:text("status").notNull().default("open"),openedAt:timestamp("opened_at",{withTimezone:true}).notNull().defaultNow(),closedAt:timestamp("closed_at",{withTimezone:true}),leftCount:integer("left_count"),rightCount:integer("right_count")
},t=>[primaryKey({columns:[t.bracketId,t.matchId]})]);
export const championshipMatchVotesReviewTable=pgTable("sigduel_championship_match_votes_review",{
 id:text("id").primaryKey(),bracketId:text("bracket_id").notNull(),matchId:text("match_id").notNull(),voterId:text("voter_id").notNull(),choiceId:text("choice_id").notNull(),createdAt:timestamp("created_at",{withTimezone:true}).notNull().defaultNow(),voidedAt:timestamp("voided_at",{withTimezone:true}),voidReason:text("void_reason")
},t=>[foreignKey({columns:[t.bracketId,t.matchId],foreignColumns:[championshipMatchReviewTable.bracketId,championshipMatchReviewTable.matchId]}).onDelete("cascade"),unique().on(t.bracketId,t.matchId,t.voterId)]);
