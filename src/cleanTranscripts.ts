// /**
//  * To run this script:
//  *
//  *     npx ts-node src/cleanTranscripts.ts
//  * */

import fs from "fs";
import path from "path";
import { generateText } from "ai";
import { openai } from "@ai-sdk/openai";
import "dotenv/config";
import Papa from "papaparse";
import PDFDocument from "pdfkit";
import { CsvRow } from "./types";

const csvFilePath = "./dataset.csv";
const outputDir = "./outputs/readableCases";

// Create output directory if it doesn't exist
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

// Read the source CSV file
const csvFile = fs.readFileSync(csvFilePath, "utf8");

Papa.parse<CsvRow>(csvFile, {
  header: true,
  complete: async (results) => {
    console.log(`Found ${results.data.length} cases.`);

    for (const row of results.data) {
      const {
        "Encounter ID": encounterId,
        "Clinical feedback": clinicalFeedback,
        HPI: hpi,
        Transcript: rawTranscript,
      } = row;

      if (!encounterId || !rawTranscript) {
        console.warn(
          `Skipping row with Encounter ID: ${
            encounterId || "Unknown"
          } due to missing data.`
        );
        return;
      }

      console.log(`Processing test case: ${encounterId}...`);

      try {
        // Pre-process the transcript to collapse repetitive tags
        const cleanedTranscript = rawTranscript.replace(
          /(\[(?:Foreign|inaudible|Forein)\]\s*){3,}/g,
          "[Extended conversation in a foreign language]\n"
        );

        console.log(cleanedTranscript);
        const { text: formattedTranscript } = await generateText({
          model: openai("gpt-4.1"),

          // prompt with some preprocessing
          prompt: `
          You are an expert medical transcriptionist. Your task is to clean and correct the following raw transcript.
          - Correct obvious speech-to-text errors based on clinical context in the surrounding lines (e.g., "34 times a day" for albuterol usage should be "3-4 times a day").
          - Fix punctuation and capitalization to improve readability.
          - Standardize speaker labels to "Doctor:", "Patient:", or "Other:".
          - Do NOT change the clinical meaning of the dialogue.
          - Do NOT add any text that wasn't spoken.
          - Do NOT summarize. Output the full, corrected transcript.

          Raw Transcript:
          ---
          ${cleanedTranscript}
          ---
        `,
        });

        // Construct the final, readable file content for txt
        const txtContent = `Encounter ID: ${encounterId}\n\nClinical Feedback:\n${clinicalFeedback}\n\n--------------------\n\nTranscript:\n${formattedTranscript}\n--------------------\n\nHPI:\n${hpi}\n\n`;
        const txtFilePath = path.join(outputDir, `${encounterId}-gpt-4.1.txt`);
        fs.writeFileSync(txtFilePath, txtContent, "utf8");
        console.log(
          `Successfully created text file: ${path.basename(txtFilePath)}`
        );

        // --- NEW: Construct the data object for JSON output ---
        const caseData = {
          encounterId,
          clinicalFeedback,
          hpi,
          transcript: formattedTranscript,
        };

        // --- NEW: Write the JSON file ---
        const jsonFilePath = path.join(outputDir, `${encounterId}.json`);
        fs.writeFileSync(
          jsonFilePath,
          JSON.stringify(caseData, null, 2),
          "utf8"
        );
        console.log(
          `Successfully created JSON file: ${path.basename(jsonFilePath)}`
        );

        // --- 2. Write the PDF file ---
        const pdfFilePath = path.join(outputDir, `${encounterId}.pdf`);
        const doc = new PDFDocument({ margin: 50 });
        // doc.pipe(fs.createWriteStream(pdfFilePath));

        // Title
        doc
          .fontSize(16)
          .font("Helvetica-Bold")
          .text(`Encounter ID: ${encounterId}`);
        doc.moveDown(2);

        // Clinical Feedback
        doc.fontSize(12).font("Helvetica-Bold").text("Clinical Feedback:");
        doc.font("Helvetica").text(clinicalFeedback, { paragraphGap: 5 });
        doc.moveDown();

        // HPI
        doc.fontSize(12).font("Helvetica-Bold").text("HPI:");
        doc.font("Helvetica").text(hpi, { paragraphGap: 5 });
        doc.moveDown();

        // Transcript
        doc.fontSize(12).font("Helvetica-Bold").text("Transcript:");
        doc.font("Helvetica").text(formattedTranscript, { lineGap: 4 });

        doc.end();
        console.log(
          `Successfully created PDF file: ${path.basename(pdfFilePath)}`
        );
      } catch (error) {
        console.error(`Failed to process ${encounterId}:`, error);
      }
    }

    console.log("\nAll cases have been processed.");
  },
  error: (error: Error) => {
    console.error("Error parsing CSV:", error.message);
  },
});
