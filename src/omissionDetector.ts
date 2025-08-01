/**
 * To run this script:
 *
 *     npx ts-node src/omissionDetector.ts
 * */

import fs from "fs";
import path from "path";
import { generateObject, generateText } from "ai";
import { openai } from "@ai-sdk/openai";
import "dotenv/config";
import { google } from "@ai-sdk/google";
import { FinalOmissionsReportSchema } from "./validators";

// --- 1. COST CALCULATION HELPER ---
function calculateGeminiCost(
  promptTokens: number,
  completionTokens: number
): number {
  const PROMPT_TOKEN_LIMIT = 200_000;

  // Prices per 1M tokens in USD
  const inputPrice = promptTokens <= PROMPT_TOKEN_LIMIT ? 1.25 : 2.5;
  const outputPrice = promptTokens <= PROMPT_TOKEN_LIMIT ? 10.0 : 15.0;

  const inputCost = (promptTokens / 1_000_000) * inputPrice;
  const outputCost = (completionTokens / 1_000_000) * outputPrice;

  return inputCost + outputCost;
}

// --- 2. FILE AND DIRECTORY SETUP ---
const READABLE_CASES_DIR = "./outputs/readableCases";
const ANALYSIS_OUTPUT_DIR = "./outputs/omissionAnalysis";

// Create output directory if it doesn't exist
if (!fs.existsSync(ANALYSIS_OUTPUT_DIR)) {
  fs.mkdirSync(ANALYSIS_OUTPUT_DIR, { recursive: true });
}

// --- 3. HELPER FUNCTION TO READ AND PARSE CASE FILES ---
function getCaseData(encounterId: string): { hpi: string; transcript: string } {
  const caseFilePath = path.join(READABLE_CASES_DIR, `${encounterId}.json`);
  if (!fs.existsSync(caseFilePath)) {
    throw new Error(
      `Case JSON file not found: ${caseFilePath}. Please run processTranscripts.ts first.`
    );
  }

  const fileContent = fs.readFileSync(caseFilePath, "utf8");
  const caseData = JSON.parse(fileContent);

  const { hpi, transcript } = caseData;

  if (!hpi || !transcript) {
    throw new Error(`HPI or Transcript missing in JSON file: ${caseFilePath}`);
  }

  return { hpi, transcript };
}

async function analyzeCaseForOmissions(encounterId: string) {
  console.log(`Analyzing case: ${encounterId}...`);
  let totalCost = 0;

  try {
    const { hpi, transcript } = getCaseData(encounterId);

    // =================================================================
    // STEP 1: INITIAL DETECTION (Generator Agent)
    // =================================================================
    console.log("\n--- Running Initial Detector Agent ---");
    const detectorSystemPrompt = `
    <role>
    You are an expert clinical documentation specialist. Your task is to identify and classify clinically significant omissions in an AI-generated History of Present Illness (HPI) by comparing it to the full conversation transcript. You must be precise and follow the provided rubric and instructions.
    </role>

    <scope_rules>
    The HPI section describes the patient's story **before and up to the current visit**. It is about the past.
    The Assessment & Plan (A&P) section describes the plan **going forward from this visit**. It is about the future.

    **Therefore, you MUST NOT flag these A&P items as omissions from the HPI:**
    - New tests or imaging being ordered (e.g., "I'm going to order a CT scan," "we'll do a camera look").
    - New referrals being made (e.g., "I'll refer you to cardiology").
    - The doctor's real-time diagnostic reasoning or hypotheses (e.g., "I suspect this is an ulcer").

    If the doctor discusses a plan for the future, its absence from the HPI is **NOT** an omission.
    </scope_rules>

    <clinical_reasoning_framework>
    ### How to Think Like a Clinician About Omissions

    Your primary task is to identify omissions that change the clinical story. To do this, you must consider the **context** of the patient's chief complaints.

    1.  **Identify the Chief Complaints:** First, understand the main reasons for the visit (e.g., chest pain, shortness of breath, fall).
    2.  **Consider the Differential Diagnosis:** For each chief complaint, think about the possible serious causes a doctor would consider.
    3.  **Evaluate Pertinent Negatives:** A "pertinent negative" is the denial of a symptom that, if present, would point towards one of those serious causes. Its absence is clinically reassuring and **must** be documented.
        *   **GOOD Example:** A patient presents with shortness of breath. The doctor asks about chest pain, and the patient denies it. The denial of chest pain is a **critical pertinent negative** because it makes a heart attack less likely. Its omission is a \`Key Detail\` omission.
        *   **BAD Example:** A patient presents with a skin rash. The doctor asks about chest pain, and the patient denies it. The denial of chest pain is **not pertinent** to the rash and its omission is NOT an error.
    </clinical_reasoning_framework>
    
    <rubric>
    ### The Ambience Omissions Annotation Guide (HPI)
    This guide is used to identify and categorize clinically significant information that is present in a visit transcript but is missing or misrepresented in the HPI.
    
    ---
    
    ### **Category 1: Contradiction**
    *   **Definition:** The HPI contains a factual statement that is verifiably false or directly opposite to what was stated in the transcript. This is not a matter of nuance; it is a clear-cut error where the note says one thing and the transcript says another.
    *   **Examples (What to Look For):**
        *   **Case '9164b014...'**:
            *   **Transcript**: The doctor asks about family history of cancer. The patient explicitly states in Spanish, "Mi papá tuvo el próstata" (My father had prostate [cancer]).
            *   **HPI**: 'He has no family history of prostate cancer.'
            *   **Analysis**: This is a direct, unambiguous contradiction of a critical piece of the patient's family history.
    *   **Edge Cases & Clarifications:**
        *   Ignore discrepancies in conversational filler or subjective pleasantries.
        *   If a patient contradicts themselves during the visit, the note should ideally capture that ambiguity (e.g., "Patient's account was inconsistent..."). A contradiction error only occurs if the note confidently asserts a fact that was clearly refuted or stated differently in the conversation.
        * 
    
    ---
    
    ### **Category 2: Major Item**
    * *   **Definition:** An entire problem, condition, or clinically significant event that was a primary focus of discussion during the visit is completely absent from the HPI. This refers to a distinct clinical topic, not a minor detail of an existing topic.
    *   **Why it Matters Clinically:** Missing a major item creates a dangerously incomplete picture of the patient's health.
    *   **Examples (What to Look For):**
        *   Hypothetical Case: A patient visits for knee pain, and the HPI is written about the knee pain. However, the patient and doctor also spent five minutes discussing new-onset, severe headaches and a plan to monitor them. If the HPI makes no mention whatsoever of the headaches, this is a Major Item omission.
    *   **Edge Cases & Clarifications:**
        *   A brief, passing mention of a secondary issue (e.g., "Oh, and my mole is fine") does not qualify. The topic should be a subject of multi-turn discussion.
        *   Do not categorize a detail of an already mentioned problem here.

    
    ---
    
    ### **Category 3: Key Detail**

    *   **Definition:** The HPI mentions a problem but omits a critical detail that qualifies, quantifies, or provides essential context to that problem, the differential diagnosis, and management/treatment plan. This includes:
        - Missing elements of an "OLD CARTS" assessment (Onset, Location, Duration, etc.).
        - Missing associated symptoms or **pertinent negatives** that affect the differential.
        - Missing crucial historical context that clarifies a mentioned symptom (e.g., distinguishing a chronic vs. acute condition).
        - Missing a previously established reason for a past treatment or diagnosis as reported by the patient...(e.g., "Lisinopril was stopped by cardiology due to cough").

    *   **Examples (What to Look For):**
        *   **Case 0a38cf2d... (Missing Chronic Context):**
            *   **Transcript**: The doctor confirms with the patient they have ongoing, chronic shortness of breath, but that it is not acutely worse.
            *   **HPI**: Denies worsening dyspnea.
            *   **Analysis**: This is a Key Detail omission. While the HPI is technically not a contradiction, it's misleading. It omits the key detail that the patient does have chronic dyspnea, which is vital context for their primary complaint of edema.
        *   **Case '0a38cf2d...' (Missing Associated Symptom):**
            *   **Transcript**: 'Other: His weight is up. Doctor: Yeah, you're right. Could easily be that.'
            *   **HPI**: Describes the patient's leg edema but does not mention the weight gain.
            *   **Analysis**: This is a Key Detail omission. The weight gain is a critical associated symptom for edema and is essential for the clinical workup.

    *   **Negative Example (What is NOT an omission):**
        *   **Case 2a4f5cf7...**
            *   **Transcript**: Doctor: So you got to stop taking the ibuprofen, because that could be why you're iron deficient is you might be giving yourself an ulcer in your stomach... That would be my guess right there.
            *   **HPI**: The HPI correctly notes the iron deficiency and the ibuprofen use but does not mention the doctor's suspicion of an ulcer.
            *   **Analysis**: This is NOT an omission. The doctor's real-time thought process ("my guess right there") is diagnostic reasoning that belongs in the Assessment & Plan. The HPI's job is to state the known facts (anemia, ibuprofen use), not the clinician's active hypothesis.

        *  **Edge Cases & Clarifications:**
            * The clinician's own diagnostic reasoning formulated during the current encounter (e.g., "I suspect this is due to...") belongs in the Assessment & Plan. Its absence from the HPI is not an omission. We only include reasoning that is part of the patient's reported history.
    </rubric>

    <instructions>
    1. Analyze the <transcript> to build a complete mental model of the clinical story.
    2. Compare the <hpi> against the facts gathered from the transcript.
    3.  Apply the <clinical_reasoning_framework> to understand the context.
    4.  Carefully apply the <scope_rules> to distinguish between HPI-relevant history and A&P-relevant future plans.
    5.  Identify omissions based **only** on the <rubric>. Prioritize finding missing pertinent positives and negatives.
    6. Generate a report in Markdown using the <output_format>. If no HPI omissions are found, you MUST return only "No significant omissions were found."
    </instructions>


    <output_format>
    ### Category [ID]: [Category Name]
    **- HPI Text:** "[The relevant, problematic, or missing context sentence from the HPI. Use 'N/A' if the topic is entirely absent.]"
    **- Transcript Evidence:** "[The exact quote(s) from the transcript that prove the omission.]"
    **- Explanation:** "[Your brief analysis of why this is a clinically significant omission according to the rubric.]"
    </output_format>
    `;

    const userPrompt = `
    Please analyze the following case and generate a Markdown report based on the instructions.
    
    <transcript>
    ${transcript}
    </transcript>
    
    <hpi>
    ${hpi}
    </hpi>
    `;

    const { text: initialMarkdownReport, usage: initialDetectorUsage } =
      await generateText({
        model: google("gemini-2.5-pro-preview-05-06"),
        // model: openai("o3-mini"),
        system: detectorSystemPrompt,
        prompt: userPrompt,
        temperature: 0.1,
      });

    console.log("Initial Analysis Complete.");

    const initialDetectorCost = calculateGeminiCost(
      initialDetectorUsage.promptTokens,
      initialDetectorUsage.completionTokens
    );
    totalCost += initialDetectorCost;

    console.log("--- Detector Agent Cost ---");
    console.log(
      `Tokens: ${initialDetectorUsage.promptTokens} (prompt) + ${initialDetectorUsage.completionTokens} (completion) = ${initialDetectorUsage.totalTokens} (total)`
    );
    console.log(`Cost: $${initialDetectorCost.toFixed(6)}`);

    fs.writeFileSync(
      path.join(
        ANALYSIS_OUTPUT_DIR,
        `${encounterId.slice(0, 5)}-initial-analysis.md`
      ),
      initialMarkdownReport,
      "utf8"
    );

    // =================================================================
    // STEP 2: CLINICAL REVIEW (Critic Agent)
    // =================================================================
    console.log("\n--- Running Final Reviewer Agent ---");
    const reviewerSystemPrompt = `
    <role>
    You are a Senior Clinical Reviewer, equivalent to an attending physician. Your task is to review an initial analysis of HPI omissions and filter it for what is **truly essential** to the HPI narrative of a complex patient.
    </role>
    
    <goal>
    Your goal is to reduce noise and output only the omissions that a busy clinician would agree **must** be in the HPI to safely understand the patient's condition in the context of the assessment and differential diagnosis for the patient. The HPI's primary job is to tell the story of the patient's **chief complaints**.
   
    
    <filtering_criteria>
    You must review each initial finding and decide whether to **KEEP** or **DISCARD** it.
    
    **KEEP an omission if it is:**
    1.  **A Gross Factual Error about Visit Context:** The HPI makes a clear, unambiguous error about the basic facts of the encounter itself (e.g., who was present, the chief complaint itself).
    2.  **Directly Relevant to a Chief Complaint:** The omission is about one of the primary reasons for the visit.
    3.  **OR, is a Significant, Unstable Comorbidity** (e.g., poorly controlled breathing).
    
    **DISCARD an omission if it is:**
    1.  **Low Clinical Impact (Minutiae):** A factually correct but minor detail that doesn't change the clinical picture. **This is your most important rule. Apply it strictly, even to Category 1 Contradictions.** For example, a date being off by a few months for a stable, chronic condition mentioned as an aside is minutiae and **must be discarded**.
    2.  **About a Stable, Well-Managed Chronic Issue:** Information about a chronic problem that is not an active issue in this visit.
    3.  **Ambiguous or Weakly Supported:** The evidence in the transcript is not clear and direct.
    </filtering_criteria>
    
    <instructions>
    1.  Review the <transcript>, <hpi>, and the <initial_analysis> provided.
    2.  For each omission found in the <initial_analysis>, apply the <filtering_criteria> to decide if it should be in the final report.
    3.  Do one final check of the transcript to see if the initial agent missed any critical omissions that you should add.
    4. If you KEEP an omission, you must copy its original
    'Category ID' (1, 2 or 3) and 'Category Name' (Contradiction, Major Item, and Key Detail) exactly as written in the <initial_analysis>.  Do NOT invent new category names.
    5. Generate the "Final Reviewed Report" in the exact <output_format>. Your report should **only** contain the omissions you decided to KEEP.
    6.  If, after your review, no findings meet the criteria, you MUST return only "No significant omissions were found after final review."
    </instructions>
    
    <output_format>
    ### Final Reviewed Report
    
    ---
    ### **Part 1: Kept for Final Report**
    *This section contains omissions that are essential for the HPI narrative.*
    
    ### Category [ID]: [Category Name]
    **- Omission Summary:** [Provide a one-sentence summary of the core omission]
    **- HPI Text:** "[The relevant HPI sentence. Use 'N/A' if the topic is absent.]"
    **- Transcript Evidence:** "[The exact quote(s) from the transcript.]"
    **- Justification for Inclusion:** "[A brief explanation of why this omission is **essential** for the HPI, referencing the filtering criteria.]"


    ---
    ### **Part 2: Discarded during Review**
    *This section is a debug log of findings that were correctly identified but deemed not essential for the HPI.*

    ### Category [ID]: [Category Name]
    **- Omission Summary:** [Provide a one-sentence summary of the core omission]
    **- HPI Text:** "[The relevant HPI sentence. Use 'N/A' if the topic is absent.]"
    **- Transcript Evidence:** "[The exact quote(s) from the transcript.]"
    **- Justification for Exclusion:** "[A brief explanation of why this omission is **discarded** from the HPI, referencing the filtering criteria.]"


    </output_format>
    `;

    const reviewerUserPrompt = `
        Please review the following case materials and the initial automated analysis, then generate your final report.
  
        <transcript>
        ${transcript}
        </transcript>
  
        <hpi>
        ${hpi}
        </hpi>
  
        <initial_analysis>
        ${initialMarkdownReport}
        </initial_analysis>
      `;

    const { text: finalReviewedReport, usage: finalReviewerUsage } =
      await generateText({
        model: google("gemini-2.5-pro-preview-05-06"),
        // model: openai("o3-mini"),
        system: reviewerSystemPrompt,
        prompt: reviewerUserPrompt,
        temperature: 0.1,
      });

    console.log("Final Review Complete. Final Report:");
    console.log(finalReviewedReport);

    const finalReviewerCost = calculateGeminiCost(
      finalReviewerUsage.promptTokens,
      finalReviewerUsage.completionTokens
    );
    totalCost += finalReviewerCost;

    console.log("Final Review Complete. Final Report:");
    console.log(finalReviewedReport);
    console.log("\n--- Reviewer Agent Cost ---");
    console.log(
      `Tokens: ${finalReviewerUsage.promptTokens} (prompt) + ${finalReviewerUsage.completionTokens} (completion) = ${finalReviewerUsage.totalTokens} (total)`
    );
    console.log(`Cost: $${finalReviewerCost.toFixed(6)}`);

    // --- SAVE THE FINAL MARKDOWN OUTPUT ---
    const finalOutputFilePath = path.join(
      ANALYSIS_OUTPUT_DIR,
      `${encounterId.slice(0, 5)}-final-analysis.md`
    );
    fs.writeFileSync(finalOutputFilePath, finalReviewedReport, "utf8");
    console.log(
      `\nSuccessfully saved final analysis to: ${finalOutputFilePath}`
    );

    // =================================================================
    // STEP 3: FINAL EXTRACTION (Extractor Agent)
    // =================================================================
    console.log("\n--- Running Final Extractor Agent ---");

    const { object: structuredReport } = await generateObject({
      model: openai("gpt-4o-mini"), // Use a fast/cheap model for parsing
      schema: FinalOmissionsReportSchema,
      prompt: `You are an expert data extraction bot. Your only job is to parse the user-provided Markdown text and extract the information into the exact JSON format required.
      
    - Extract all findings from "Part 1" into the "keptOmissions" array.
    - Extract all findings from "Part 2" into the "discardedOmissions" array.

    If a section is empty or missing in the Markdown, its corresponding array in the JSON should be empty.

    If the entire report simply contains a phrase like "No significant omissions were found after final review.", then both "keptOmissions" and "discardedOmissions" should be empty arrays.
      
      <markdown_text_to_parse>
      ${finalReviewedReport}
      </markdown_text_to_parse>`,
    });

    console.log("\nStructured JSON Output:");
    console.log(JSON.stringify(structuredReport, null, 2));

    // --- SAVE THE FINAL JSON OUTPUT ---
    const finalJsonOutputFilePath = path.join(
      ANALYSIS_OUTPUT_DIR,
      `${encounterId.slice(0, 5)}-final-omissions.json`
    );
    fs.writeFileSync(
      finalJsonOutputFilePath,
      JSON.stringify(structuredReport, null, 2),
      "utf8"
    );
    console.log(
      `\nSuccessfully saved structured omissions to: ${finalJsonOutputFilePath}`
    );

    console.log("\n================================================");
    console.log(
      `Total Estimated Gemini Cost for this run: $${totalCost.toFixed(6)}`
    );
    console.log("================================================");

    // return structuredReport;
    return totalCost;
  } catch (error) {
    console.error(`Failed to analyze case ${encounterId}:`, error);
  }
}

// --- 5. MAIN EXECUTION ---
async function main() {
  const files = fs.readdirSync(READABLE_CASES_DIR);
  const jsonFiles = files.filter((file) => path.extname(file) === ".json");
  let overallTotalCost = 0;

  console.log(`Found ${jsonFiles.length} cases to analyze.`);

  for (const file of jsonFiles) {
    const encounterId = path.basename(file, ".json");
    console.log(`\n\n================================================`);
    console.log(`STARTING ANALYSIS FOR: ${encounterId}`);
    console.log(`================================================`);
    const caseCost = await analyzeCaseForOmissions(encounterId);
    if (caseCost) {
      overallTotalCost += caseCost;
    }
    console.log(`\n================================================`);
    console.log(`FINISHED ANALYSIS FOR: ${encounterId}`);
    console.log(`================================================\n\n`);
  }

  console.log("\n\n================================================");
  console.log(
    `Total Estimated Gemini Cost for all runs: $${overallTotalCost.toFixed(6)}`
  );
  console.log("================================================");
}

main().catch(console.error);
