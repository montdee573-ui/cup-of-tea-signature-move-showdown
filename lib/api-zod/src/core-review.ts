import {z} from "zod";
export const CoreReviewQuerySchema=z.object({
 mode:z.enum(["recreation","original"]),
 occluded:z.enum(["none","A","B"]),
 catalogVersion:z.literal("synthetic-v1"),
}).strict();
const evidenceBase={participant:z.enum(["A","B"]),trialOnly:z.literal(true),officialResultId:z.null()};
const measured={...evidenceBase,peakDegrees:z.number(),peakTimeSeconds:z.number(),confidence:z.number(),confidenceSource:z.literal("assigned fixture metadata"),humanReviewRequired:z.literal(true)};
export const CoreReviewEvidenceSchema=z.discriminatedUnion("status",[
 z.object({...evidenceBase,status:z.literal("unavailable"),reason:z.string()}),
 z.object({...measured,status:z.literal("original-declaration"),reference:z.null()}),
 z.object({...measured,status:z.literal("synthetic-observation"),referenceId:z.string(),referenceVersion:z.string(),provenanceHash:z.string(),meanDeviationDegrees:z.number(),peakDelaySeconds:z.number()}),
]);
export const CoreReviewResponseSchema=z.object({
 trialOnly:z.literal(true),officialResultId:z.null(),reference:z.object({
  referenceId:z.string(),version:z.string(),moveLabel:z.string(),category:z.string(),source:z.string(),
  permissionStatus:z.literal("synthetic-trial-only"),reviewStatus:z.literal("approved-for-demo"),provenanceHash:z.string(),
 }).nullable(),
 evidence:z.array(CoreReviewEvidenceSchema).length(2),
});
export type CoreReviewResponse=z.infer<typeof CoreReviewResponseSchema>;
