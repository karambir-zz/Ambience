# The Ambience Omissions Annotation Guide (HPI)

This guide is used to identify and categorize clinically significant information that is present in a visit transcript but is missing or misrepresented in the HPI.

---

### **Category 1: Contradiction**

- **Definition:** The HPI contains a factual statement that is verifiably false or directly opposite to what was stated in the transcript. This is not a matter of nuance; it is a clear-cut error where the note says one thing and the transcript says another.
- **Examples (What to Look For):**
  - **Case '9164b014...'**:
    - **Transcript**: The doctor asks about family history of cancer. The patient explicitly states in Spanish, "Mi papá tuvo el próstata" (My father had prostate [cancer]).
    - **HPI**: 'He has no family history of prostate cancer.'
    - **Analysis**: This is a direct, unambiguous contradiction of a critical piece of the patient's family history.
- **Edge Cases & Clarifications:**
  - Ignore discrepancies in conversational filler or subjective pleasantries.
  - If a patient contradicts themselves during the visit, the note should ideally capture that ambiguity (e.g., "Patient's account was inconsistent..."). A contradiction error only occurs if the note confidently asserts a fact that was clearly refuted or stated differently in the conversation.

---

### **Category 2: Major Item**

- **Definition:** An entire problem, condition, or clinically significant event that was a primary focus of discussion during the visit is completely absent from the HPI. This refers to a distinct clinical topic, not a minor detail of an existing topic.
- **Why it Matters Clinically:** Missing a major item creates a dangerously incomplete picture of the patient's health.
- **Examples (What to Look For):**
  - Hypothetical Case: A patient visits for knee pain, and the HPI is written about the knee pain. However, the patient and doctor also spent five minutes discussing new-onset, severe headaches and a plan to monitor them. If the HPI makes no mention whatsoever of the headaches, this is a Major Item omission.
- **Edge Cases & Clarifications:**
  - A brief, passing mention of a secondary issue (e.g., "Oh, and my mole is fine") does not qualify. The topic should be a subject of multi-turn discussion.
  - Do not categorize a detail of an already mentioned problem here.

---

### **Category 3: Key Detail**

- **Definition:** The HPI mentions a problem but omits a critical detail that qualifies, quantifies, or provides essential context to that problem, the differential diagnosis, and management/treatment plan. This includes:

  - Missing elements of an "OLD CARTS" assessment (Onset, Location, Duration, etc.).
  - Missing associated symptoms or **pertinent negatives** that affect the differential.
  - Missing crucial historical context that clarifies a mentioned symptom (e.g., distinguishing a chronic vs. acute condition).
  - Missing a previously established reason for a past treatment or diagnosis as reported by the patient...(e.g., "Lisinopril was stopped by cardiology due to cough").

- **Examples (What to Look For):**
  - **Case 0a38cf2d... (Missing Chronic Context):**
    - **Transcript**: The doctor confirms with the patient they have ongoing, chronic shortness of breath, but that it is not acutely worse.
    - **HPI**: Denies worsening dyspnea.
    - **Analysis**: This is a Key Detail omission. While the HPI is technically not a contradiction, it's misleading. It omits the key detail that the patient does have chronic dyspnea, which is vital context for their primary complaint of edema.
  - **Case '0a38cf2d...' (Missing Associated Symptom):**
    - **Transcript**: 'Other: His weight is up. Doctor: Yeah, you're right. Could easily be that.'
    - **HPI**: Describes the patient's leg edema but does not mention the weight gain.
    - **Analysis**: This is a Key Detail omission. The weight gain is a critical associated symptom for edema and is essential for the clinical workup.
