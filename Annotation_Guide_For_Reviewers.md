### Omissions Annotation Guide for Clinical Reviewers

#### 1. Objective

The primary goal of this initial review is to **validate the annotation rubric itself**. By having multiple reviewers categorize the same set of potential omissions, we can measure inter-rater reliability (IRR) and ensure the rubric's definitions are clear and consistently applicable.

#### 2. The Annotation Workflow

You will be presented with a list of **potential omissions** that have been pre-identified by an AI model. Your task is to review each suggestion and assign it to one of the four categories below.

#### 3. The Annotation Rubric

For each potential omission, please assign one of the following four categories. Review them in order from 1 down to 0.

##### **Category 1: Contradiction**

- **Definition:** The HPI contains a factual statement that is verifiably false or directly opposite to what was stated in the transcript. This is a clear-cut error.
- **Example:**
  - **Transcript:** _"My father had prostate cancer around age 70."_
  - **HPI:** _"He has no family history of prostate cancer."_
- **Action:** If this is met, label it **Contradiction** and stop.

##### **Category 2: Major Item**

- **Definition:** An entire, distinct clinical problem that was a primary focus of discussion during the visit is completely absent from the HPI.
- **Example:** The HPI details a patient's knee pain, but makes no mention of the 5-minute discussion they had with the doctor about new, severe headaches.
- **Action:** If this is met, label it **Major Item** and stop.

##### **Category 3: Key Detail**

- **Definition:** The HPI mentions a problem but omits a critical detail that qualifies it or provides essential context (e.g., missing OLD CARTS, an important associated symptom, a pertinent negative, or key historical context).
- **Example:**
  - **Transcript:** _"Other: His weight is up. Doctor: Yeah, you're right. Could easily be that."_
  - **HPI:** Describes the patient's leg edema but does not mention the associated weight gain. (This is a Key Detail omission, as weight gain is a critical associated symptom for edema).
- **Action:** If this is met, label it **Key Detail** and stop.

##### **Category 0: Not an Omission**

- **Definition:** If a potential omission does not meet the criteria for Category 1, 2, or 3, it should be labeled **Not an Omission**.
- **Justification Guidance:** The following list describes the most common reasons why a finding should be discarded. Please use these to help guide your decision and to write your reasoning in the output table.
  1.  **Belongs in Assessment & Plan:** The information is about the future plan, not the patient's past story (e.g., ordering new tests, making referrals, the doctor's real-time hypotheses like _"I suspect it's an ulcer"_).
  2.  **Clinically Insignificant Minutiae:** The detail is factually correct but does not change the clinical picture (e.g., a date is off by a few weeks for a stable chronic issue;
  3.  **Information is Present:** The information is already in the HPI, perhaps just worded differently.
  4.  **Weak or Ambiguous Evidence:** The transcript is unclear, or the patient's account is too vague to support the flagged omission.
  5.  **Stable Chronic Issue:** The information relates to a well-managed chronic problem that is not an active focus of the current visit.

#### 4. Step-by-Step Review Process

For each case you review:

1.  **Familiarize Yourself:** Briefly read the provided HPI to understand the main story and chief complaints.
2.  **Review Each Suggestion:** For each AI-generated "potential omission" on your list, examine the provided `HPI Text` and `Transcript Evidence`.
3.  **Apply the Rubric:**
    - Does it meet the criteria for **Category 1: Contradiction**? If yes, label it and move to the next suggestion.
    - If not, does it meet the criteria for **Category 2: Major Item**? If yes, label it and move on.
    - If not, does it meet the criteria for **Category 3: Key Detail**? If yes, label it and move on.
    - If it meets none of the above, label it **Category 0: Not an Omission**.
4.  **Provide Reasoning:** For each suggestion, provide a brief sentence explaining your decision, using the Justification Guidance for Category 0 if applicable.

#### 5. Output Format

Please record your findings in a table with the following columns:

| Case ID     | Omission Description (from AI) | Your Category (0-3) | Your Reasoning                                               |
| :---------- | :----------------------------- | :------------------ | :----------------------------------------------------------- |
| `[Case ID]` | `[AI-generated summary]`       | `Contradiction`     | `Directly contradicts family history.`                       |
| `[Case ID]` | `[AI-generated summary]`       | `Not an Omission`   | `This is the doctor's hypothesis, belongs in A&P.`           |
| `[Case ID]` | `[AI-generated summary]`       | `Key Detail`        | `Missing weight gain is a key associated symptom for edema.` |
