import { z } from "zod";

// --- NEW: ZOD SCHEMAS FOR STRUCTURED OUTPUT ---
export const OmissionSchema = z.object({
  categoryNumber: z
    .number()
    .describe("The category ID number of the omission (e.g., 1, 2, or 3)."),
  categoryName: z
    .string()
    .describe(
      "The category name of the omission (e.g., 'Contradiction', 'Major Item', 'Key Detail')."
    ),
  omissionSummary: z
    .string()
    .describe("The one-sentence summary of the core omission."),
  hpiText: z
    .string()
    .describe(
      "The relevant problematic or missing text from the HPI. Should be 'N/A' if the topic was entirely absent."
    ),
  transcriptEvidence: z
    .string()
    .describe("The exact quote from the transcript that proves the omission."),
  justification: z
    .string()
    .describe(
      "The justification for why this omission was kept (for inclusion) or discarded (for exclusion)."
    ),
});

export const FinalOmissionsReportSchema = z.object({
  keptOmissions: z
    .array(OmissionSchema)
    .describe(
      "An array of clinically significant omissions that were kept after the final review."
    ),
  discardedOmissions: z
    .array(OmissionSchema)
    .describe(
      "An array of clinically insignificant omissions that were discarded after the final review."
    ),
});
