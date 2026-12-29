import { z } from "zod";
import { LocaleCodeSchema } from "./languages";

export const ScanStatusSchema = z.enum([
  "processing",
  "needs_prescription",
  "needs_clarification",
  "identified",
  "unresolved",
  "failed",
]);
export type ScanStatus = z.infer<typeof ScanStatusSchema>;

export const InputSourceSchema = z.enum(["camera", "upload", "sample"]);
export type InputSource = z.infer<typeof InputSourceSchema>;

export const ClarificationFieldSchema = z.enum([
  "strength",
  "formulation",
  "composition",
  "pack_side",
  "prescription_line",
]);
export type ClarificationField = z.infer<typeof ClarificationFieldSchema>;

export const ScanQuestionOptionSchema = z.object({
  id: z.string(),
  label: z.string(),
  value: z.string(),
  packColor: z.string().optional(),
  formulation: z.string().optional(),
});

export const ScanQuestionSchema = z.object({
  id: z.string(),
  field: ClarificationFieldSchema,
  printed: z.string().optional(),
  prompt: z.string(),
  inputModes: z.array(z.enum(["touch", "voice", "closeup"])),
  options: z.array(ScanQuestionOptionSchema),
  allowCantTell: z.boolean().default(true),
  revision: z.number().int().nonnegative(),
});
export type ScanQuestion = z.infer<typeof ScanQuestionSchema>;

export const ProductFactPanelSchema = z.object({
  productId: z.string(),
  brandName: z.string(),
  genericIngredients: z.array(
    z.object({
      name: z.string(),
      strength: z.string(),
    })
  ),
  formulation: z.string(),
  releaseType: z.string(),
  manufacturer: z.string(),
  packPhotoAlt: z.string(),
  sourceRevision: z.string(),
});
export type ProductFactPanel = z.infer<typeof ProductFactPanelSchema>;

export const LearnPanelSchema = z.object({
  commonUses: z.array(z.string()),
  precautions: z.array(z.string()),
  sideEffects: z.array(z.string()),
  sourceReference: z.string(),
  revision: z.string(),
});
export type LearnPanel = z.infer<typeof LearnPanelSchema>;

export const PersonalPrescriptionPanelSchema = z.object({
  verificationState: z.enum(["simulated_verified", "held", "not_supplied"]),
  simulatedNotice: z.string().optional(),
  dose: z.string().optional(),
  route: z.string().optional(),
  frequency: z.string().optional(),
  timing: z.string().optional(),
  conditions: z.string().optional(),
  duration: z.string().optional(), // "Not stated" when omitted
  holdReason: z.string().optional(),
  cropNote: z.string().optional(),
  sourceRevision: z.string().optional(),
});
export type PersonalPrescriptionPanel = z.infer<typeof PersonalPrescriptionPanelSchema>;

export const NonPrescriptionPanelSchema = z.object({
  applicable: z.boolean(),
  generalLabelNote: z.string().optional(),
  directions: z.string().optional(),
  durationLimit: z.string().optional(),
  sourceReference: z.string().optional(),
});
export type NonPrescriptionPanel = z.infer<typeof NonPrescriptionPanelSchema>;

export const UncertaintyPanelSchema = z.object({
  reasonCode: z.enum([
    "strength_conflict",
    "insufficient_evidence",
    "retired_label",
    "lookalike_unresolved",
    "prescription_mismatch",
    "missing_source",
    "wrong_subject",
    "unclear_subject",
  ]),
  stripIssue: z.enum(["partial", "loose"]).optional(),
  printed: z.string().optional(),
  labelName: z.string().optional(),
  heading: z.string().optional(),
  missingOrConflictingField: z.string(),
  explanation: z.string(),
  nextUsefulAction: z.string(),
  offerPharmacistHelp: z.boolean(),
  readingIssue: z.enum(["handwriting","framing","text"]).optional(),
  detectedSubject: z.enum(["pack", "prescription"]).optional(),
});
export type UncertaintyPanel = z.infer<typeof UncertaintyPanelSchema>;

export const CreateScanRequestSchema = z.object({
  source: InputSourceSchema,
  scanMode: z.enum(["pack", "prescription"]).optional(),
  sampleId: z.string().optional(),
  gtin: z.string().regex(/^\d{14}$/).optional(),
  previous: z.object({ scanId: z.string(), revision: z.number().int() }).optional(),
  imageDataUrl: z.string().max(4_000_000).optional(),
  consentAccepted: z.literal(true),
  locale: LocaleCodeSchema,
  hasPrescription: z.boolean().optional(),
  prescriptionSampleId: z.string().optional(),
  prescriptionDataUrl: z.string().max(4_000_000).optional(),
});
export type CreateScanRequest = z.infer<typeof CreateScanRequestSchema>;

export const AttachPrescriptionRequestSchema = z.object({
  revision: z.number().int().nonnegative(),
  prescriptionSampleId: z.string().optional(),
  prescriptionDataUrl: z.string().max(4_000_000).optional(),
  declined: z.boolean().optional(),
});
export type AttachPrescriptionRequest = z.infer<typeof AttachPrescriptionRequestSchema>;

export const VoiceTopicSchema = z.enum(["uses", "ingredients", "precautions", "side_effects", "refer", "clarify"]);
export type VoiceTopic = z.infer<typeof VoiceTopicSchema>;

export const VoiceAnswerRequestSchema = z.object({
  questionId: z.string(),
  revision: z.number().int().nonnegative(),
  locale: LocaleCodeSchema,
  audioBase64: z.string().min(1).max(6_000_000).optional(),
  previousTopic: VoiceTopicSchema.optional(),
  previousTurnId: z.string().max(80).optional(),
  choice: z.enum(["uses","side_effects","ingredients","precautions","medicine","test","care","unclear"]).optional(),
}).refine(input => Boolean(input.choice) !== Boolean(input.audioBase64));
export type VoiceAnswerRequest = z.infer<typeof VoiceAnswerRequestSchema>;

export const FeverGuideSchema = z.object({
  kind: z.literal("adult-fever"),
  medicines: z.array(z.object({
    name: z.enum(["Paracetamol", "Ibuprofen"]),
    use: z.string().min(1),
    precaution: z.string().min(1),
  }).strict()).length(2),
}).strict();
export type FeverGuide = z.infer<typeof FeverGuideSchema>;

export const VoiceAnswerResponseSchema = z.object({
  transcript: z.string(),
  confidence: z.number().min(0).max(1).optional(),
  topic: VoiceTopicSchema.optional(),
  guide: FeverGuideSchema.optional(),
  showDocument: z.boolean().optional(),
  showTopics: z.boolean().optional(),
  answer: z.string().optional(),
  turnId: z.string().optional(),
  provider: z.enum(["sarvam_saaras", "mock"]),
  needsConfirmation: z.boolean(),
});
export type VoiceAnswerResponse = z.infer<typeof VoiceAnswerResponseSchema>;

export const SubmitAnswerRequestSchema = z.object({
  questionId: z.string(),
  revision: z.number().int().nonnegative(),
  answerValue: z.string(),
  cantTell: z.boolean().optional(),
});
export type SubmitAnswerRequest = z.infer<typeof SubmitAnswerRequestSchema>;

const PrescriptionSectionSchema = z.object({
  kind: z.enum(["medicine","test","care"]),
  lines: z.array(z.string().min(1)).min(1),
});
export type PrescriptionSection = z.infer<typeof PrescriptionSectionSchema>;

export const ScanStateResponseSchema = z.object({
  scanId: z.string(),
  status: ScanStatusSchema,
  revision: z.number().int().nonnegative(),
  sessionToken: z.string().optional(),
  documentPartial: z.boolean().optional(),
  documentText: z.string().optional(),
  documentSections: z.array(PrescriptionSectionSchema).optional(),
  question: ScanQuestionSchema.optional(),
  product: ProductFactPanelSchema.optional(),
  learn: LearnPanelSchema.optional(),
  personalPrescription: PersonalPrescriptionPanelSchema.optional(),
  nonPrescription: NonPrescriptionPanelSchema.optional(),
  uncertainty: UncertaintyPanelSchema.optional(),
});
export type ScanStateResponse = z.infer<typeof ScanStateResponseSchema>;

export const PlaybackRequestSchema = z.object({
  scanId: z.string(),
  locale: LocaleCodeSchema,
  speed: z.enum(["normal", "slower"]),
  section: z.union([VoiceTopicSchema, z.enum(["identity", "ingredients", "product", "learn", "personal_prescription", "non_prescription", "help", "document"])]),
  stream: z.boolean().optional(),
  revision: z.number().int().optional(),
  confirmedPrivatePlayback: z.boolean().optional(),
  documentTopic: PrescriptionSectionSchema.shape.kind.optional(),
  turnId: z.string().min(8).max(100).optional(),
});
export type PlaybackRequest = z.infer<typeof PlaybackRequestSchema>;

export const PlaybackResponseSchema = z.object({
  allowed: z.boolean(),
  locale: LocaleCodeSchema,
  textToSpeak: z.string().optional(),
  reasonIfUnavailable: z.string().optional(),
  revision: z.number().int().nonnegative(),
});
export type PlaybackResponse = z.infer<typeof PlaybackResponseSchema>;

export const ReviewDecisionRequestSchema = z.object({
  decision: z.enum(["approve", "hold"]),
  note: z.string().optional(),
});
export type ReviewDecisionRequest = z.infer<typeof ReviewDecisionRequestSchema>;

export const ErrorResponseSchema = z.object({
  code: z.enum([
    "INVALID_INPUT",
    "SESSION_NOT_FOUND",
    "STALE_REVISION",
    "CONSENT_REQUIRED",
    "PLAYBACK_BLOCKED",
    "VOICE_UNAVAILABLE",
    "RATE_LIMITED",
  ]),
  message: z.string(),
});
export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;
