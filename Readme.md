# Ambience Healthcare - Omissions Rubric and Detector

This repository contains the deliverables for the Clinical Research PM Take-home assignment.

## Deliverables

### 1. Slide Deck

The main presentation can be found in **[Ambience_Presentation.pdf](Ambience_Presentation.pdf)**.

This deck covers:

- The problem definition.
- The development of the three-category clinical impact rubric.
- The evolution of the prototype from a single agent to a "Generator + Critic" pipeline.
- A detailed plan for quantitative and qualitative evaluation, including rubric validation and model performance

### 2. Framework Documentation

This section contains the core documents defining the project's methodology.

- **[Omissions_Rubric.md](Omissions_Rubric.md)**: This is the detailed, three-category clinical impact rubric used by the AI prototype to identify and classify omissions. It's designed to be the "source of truth" for the automated system.

- **[Annotation_Guide_For_Reviewers.md](Annotation_Guide_For_Reviewers.md)**: This is the instruction manual for human clinical reviewers. Its primary purpose is to **validate the rubric itself** by measuring inter-rater reliability. Once validated, this guide then provides the standard operating procedure for creating the gold-standard dataset needed to evaluate the Prototype's performance.

### 3. Prototype Demonstration

The prototype is a multi-agent LLM pipeline built with TypeScript. The source code can be found in the `/src` directory.

To demonstrate the prototype's functionality, I have included two key examples referenced in the presentation. Each example folder shows the step-by-step transformation of data through the pipeline:

- **[Case `0a38cf2d` (Edema & Dyspnea)](./examples/case-0a38cf2d-edema-dyspnea/):** This is a case that demonstrates the protoype's ability to catch nuanced clinical details and major contradictions.
- **[Case `5b0e2f0d` (False Negative Feedback)](./examples/case-5b0e2f0d-false-negative-feedback/):** This case shows the prototype acting as an objective source of truth, correctly identifying that an omission flagged by a clinician (missing chest pain and sob) was not actually present.

Each folder contains:

1.  `input.json`: The cleaned HPI and Transcript fed into the system.
2.  `1_generator_output.md`: The initial high-recall analysis from the Generator agent.
3.  `2_critic_output.md`: The final high-precision report from the Critic agent, including justifications for keeping and discarding findings.
4.  `3_final_output.json`: The final, structured JSON output ready for downstream systems.

#### Source Code Breakdown

The `/src` directory contains the scripts that power the data processing and analysis pipeline. Here's how they work together:

1.  **`extractRawData.ts`**: This script starts the process. It reads the `dataset.csv`, and for each row, it extracts the raw data into a separate text file inside `./outputs/rawCases`. This is a preliminary step to organize the data by case.

2.  **`cleanTranscripts.ts`**: This is the main pre-processing step. It reads the raw data from `dataset.csv`, sends the transcript to a GPT model for cleaning and standardization (fixing typos, standardizing speaker labels), and then saves the cleaned, structured data (HPI, transcript, feedback) into a `.json` file for each case in `./outputs/readableCases`. These JSON files are the primary input for the analysis pipeline.

3.  **`omissionDetector.ts`**: This is the core of the prototype. It runs the full, end-to-end "Generator + Critic + Extractor" pipeline for each case. It iterates through the cleaned `.json` files, performs the multi-step omission analysis, and saves all outputs (initial analysis, final reviewed report, and structured JSON) into the `./outputs/omissionAnalysis` directory.

4.  **`extractFinalData.ts`**: This is a convenience script. It allows re-running just the final data extraction step (parsing the final markdown report into JSON) without having to re-run the expensive and time-consuming LLM analysis steps. This is useful for development and debugging the output structure.
