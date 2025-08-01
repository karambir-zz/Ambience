/**
 * To run this script:
 *
 *     npx ts-node src/extractFinalData.ts
 * */

import fs from "fs";
import path from "path";
import { generateObject } from "ai";
import { openai } from "@ai-sdk/openai";
import "dotenv/config";
import { FinalOmissionsReportSchema } from "./validators";

// --- 1. SETUP ---
const ANALYSIS_OUTPUT_DIR = "./outputs/omissionAnalysis";

// --- 2. EXTRACTION FUNCTION ---
async function extractStructuredReport(
  finalAnalysisContent: string,
  encounterId: string
) {
  console.log(`\n--- Running Final Extractor Agent for ${encounterId} ---`);

  try {
    const { object: structuredReport } = await generateObject({
      model: openai("gpt-4o-mini"), // Use a fast/cheap model for parsing
      schema: FinalOmissionsReportSchema,
      prompt: `You are an expert data extraction bot. Your only job is to parse the user-provided Markdown text and extract the information into the exact JSON format required.

    The Markdown has two potential sections: "Part 1: Kept for Final Report" and "Part 2: Discarded during Review".

    - Extract all findings from "Part 1" into the "keptOmissions" array.
    - Extract all findings from "Part 2" into the "discardedOmissions" array.

    If a section is empty or missing in the Markdown, its corresponding array in the JSON should be empty.

    If the entire report simply contains a phrase like "No significant omissions were found after final review.", then both "keptOmissions" and "discardedOmissions" should be empty arrays.

    <markdown_text_to_parse>
    ${finalAnalysisContent}
    </markdown_text_to_parse>`,
    });

    console.log("\nStructured JSON Output:");
    console.log(JSON.stringify(structuredReport, null, 2));

    // --- SAVE THE FINAL JSON OUTPUT ---
    const finalJsonOutputFilePath = path.join(
      ANALYSIS_OUTPUT_DIR,
      `${encounterId}-final-omissions.json`
    );
    fs.writeFileSync(
      finalJsonOutputFilePath,
      JSON.stringify(structuredReport, null, 2),
      "utf8"
    );
    console.log(
      `\nSuccessfully saved structured omissions to: ${finalJsonOutputFilePath}`
    );
  } catch (error) {
    console.error(
      `Failed to extract structured report for ${encounterId}:`,
      error
    );
  }
}

// --- 3. MAIN EXECUTION ---
async function main() {
  const files = fs.readdirSync(ANALYSIS_OUTPUT_DIR);
  const finalAnalysisFiles = files.filter((file) =>
    file.endsWith("-final-analysis.md")
  );

  if (finalAnalysisFiles.length === 0) {
    console.log("No '*-final-analysis.md' files found to parse.");
    return;
  }

  console.log(
    `Found ${finalAnalysisFiles.length} final analysis files to parse.`
  );

  for (const file of finalAnalysisFiles) {
    const encounterId = path.basename(file, "-final-analysis.md");
    const filePath = path.join(ANALYSIS_OUTPUT_DIR, file);
    const finalAnalysisContent = fs.readFileSync(filePath, "utf8");

    await extractStructuredReport(finalAnalysisContent, encounterId);
  }

  console.log("\n\n================================================");
  console.log("Finished parsing all final analysis files.");
  console.log("================================================");
}

main().catch(console.error);
