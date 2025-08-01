/**
 * To run this script:
 *
 *     npx ts-node src/extractRawData.ts
 * */

import fs from "fs";
import Papa from "papaparse";
import path from "path";
import { CsvRow } from "./types";

const filePath = "./dataset.csv";
const outputDir = "./outputs/rawCases";

// Create output directory if it doesn't exist
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir);
}

const file = fs.readFileSync(filePath, "utf8");

Papa.parse<CsvRow>(file, {
  header: true,
  complete: function (results) {
    results.data.forEach((row) => {
      const encounterId = row["Encounter ID"];
      const transcript = row["Transcript"];
      const hpi = row["HPI"];
      const clinicalFeedback = row["Clinical feedback"];

      const fileContent = `Encounter ID: ${encounterId}\n\nClinical Feedback:\n${clinicalFeedback}\n--------------------\n\nTranscript:\n${transcript}\n--------------------\n\nHPI:\n${hpi}\n\n`;

      const outputFilePath = path.join(outputDir, `${encounterId}.txt`);
      fs.writeFileSync(outputFilePath, fileContent);
    });

    console.log(
      `Successfully created files for each case in the "${outputDir}" directory.`
    );
  },
  error: function (error: Error) {
    console.error("Error parsing CSV:", error.message);
  },
});
