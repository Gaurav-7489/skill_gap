# Viva preparation

| Question | Answer |
| --- | --- |
| What is the project solving? | It connects resume evidence and career requirements with a weekly preparation plan and application history. |
| What does NLP do here? | It identifies sections, contact patterns and skill aliases in unstructured text. |
| Why do word boundaries matter? | A search for Java should avoid matching JavaScript. Short names such as C and C# need punctuation-aware boundaries. |
| What is TF-IDF? | It gives higher weight to terms that are frequent in one document and less common across the compared documents. |
| What is cosine similarity? | It compares the directions of numeric vectors. Similar directions suggest similar feature patterns. |
| What are embeddings? | They are dense numeric representations produced by a trained model. Similar phrases can be close even if they use different words. |
| What happens without embeddings? | The semantic weight transfers to TF-IDF. Unavailable optional coverage is dropped and other weights normalize. |
| Is compatibility a prediction? | It measures alignment under the selected features and weights. No hiring outcome data is used. |
| How do you infer skill level? | The student supplies a 1–5 assessment. A resume mention alone leaves proficiency unassessed. |
| How do you allocate study time? | Prerequisites come first. Difficulty and self-assessment set a task estimate, and the available hours determine week boundaries. |
| How are answers evaluated? | A rubric checks expected concepts, completeness, structure and optional semantic similarity. Feedback identifies missing concepts. |
| How are readiness scores different? | Readiness combines role proficiency, learning completion, interviews, resume completeness and projects for the target role. |
| Why PostgreSQL? | It supports transactions, ownership relationships, integrity constraints and persistent progress. |
| How do you protect data? | Argon2id password hashes, short-lived JWTs, rotating HTTP-only refresh cookies, ownership conditions and server-enforced admin checks. |
| How did you verify the system? | Known score fixtures, actual PDF and DOCX documents, PostgreSQL-backed integration tests and browser flows on live services. |
| Where can it fail? | Scanned PDFs have no text for extraction, aliases can be ambiguous, and heuristic scoring can miss valid paraphrases. |

For a calculation on the board, use the [72.2% walkthrough](ML_ALGORITHMS.md#matching-and-recommendations) and show the same component fields in the app.
