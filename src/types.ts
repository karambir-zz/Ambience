import z from "zod";

// Defines the structure for a single row in the CSV data.
export interface CsvRow {
  "Encounter ID": string;
  Transcript: string;
  HPI: string;
  "Clinical feedback": string;
}
