# ML and NLP algorithms

## Resume analysis

PDF extraction uses PyMuPDF. DOCX extraction reads bounded, validated Office Open XML, then uses python-docx for paragraphs and tables. Section headings identify education, projects, experience and certifications. A case-insensitive longest-name matcher normalizes aliases while enforcing token boundaries. Short ambiguous abbreviations such as C, R and ML are matched in uppercase. Contact and name extraction are heuristics. Students can review and correct suggestions.

```mermaid
flowchart LR
    A[PDF or DOCX] --> B[Validate signature and size]
    B --> C[Read text and split sections]
    C --> D[Find boundary-aware taxonomy aliases]
    C --> E[Check contact and resume content]
    D --> F[Save detected evidence]
    E --> F
    F --> G[Student reviews and corrects]
```

Resume completeness assigns 20 points each to contact, education, experience or projects, recognized skills and summary. The synthetic test resume covers all five, so its score is 100. Each check tests the presence of evidence in the document. Resume mentions alone do not establish proficiency.

## Matching and recommendations

TF-IDF converts text into numeric vectors using word and bigram frequency, with more weight for terms that occur in fewer texts. Cosine similarity compares direction. Its value is 1 for equal nonzero vectors and 0 for orthogonal vectors. The optional Sentence Transformer produces dense embedding vectors that can capture similar meanings with different words. Both similarities are clamped to 0–1 and expressed as percentages.

```mermaid
flowchart LR
    A[Profile skills and resume text] --> C[Required and optional skill coverage]
    B[Catalogue job or pasted description] --> C
    A --> D[TF-IDF vectors]
    B --> D
    A --> E[Optional local embeddings]
    B --> E
    D --> F[Cosine similarities]
    E --> F
    C --> G[Weighted score and skill explanation]
    F --> G
    G --> H[Save analysis in PostgreSQL]
```

The default blend is 50% required skill coverage, 25% semantic similarity, 15% TF-IDF, and 10% optional coverage. When the semantic model is unavailable its weight goes to TF-IDF. Absent coverage components are removed and effective weights rescale proportionally. An empty text pair has zero lexical similarity. A compatibility result expresses the model's comparison, with no hiring probability attached.

**Worked example.** The test fixture presents one of two required skills, no optional requirements, identical nonempty evidence and job text, and an unavailable embedding model. The score is `(50 × 50 + 100 × 40) / 90 = 72.2`, with effective weights of 55.56% and 44.44%. Both component values and effective weights are returned by the API.

Career recommendations use 80% required coverage, 10% optional coverage, and 10% TF-IDF text similarity. Career recommendations and per-job matches have separate purposes. Best-match catalogue browsing ranks in-memory over a small curated catalogue and paginates the result.

## Gaps and learning

Required skills are matched when the student rates them at or above the target. Missing skills have no identified evidence. A mentioned or manually added required skill is marked as needing improvement when its level is absent or below target. Optional requirements retain their own label. Priority combines required status, target level, prerequisite demand and self-assessed level. A depth-first traversal schedules prerequisites before dependent skills. The plan assigns study, practice and mini-project objectives by skill difficulty and self-assessed proficiency. Work is split across weeks based on available hours. Regeneration retains completed tasks and their recorded hours.

## Interview practice

Answers are scored on expected-concept coverage, completeness and context/action/result markers. Semantic similarity to a sample answer is included when available. Without it, the 55/15/15 direct weights are normalized over a total of 85. A single expected concept can count once. Reports average the question scores and display category results. The rubric can miss paraphrases and cannot establish technical correctness independently.

## Career readiness

Readiness uses target-role skill coverage 35%, learning completion 25%, average target-role interview score 20%, resume completeness 10%, and project completion 10%. An unavailable component is shown as unassessed. The backend redistributes its weight across available components and records at most one score per account per UTC day when analytics or overview is viewed.

**Worked example.** If the only assessed components are role skills at 40% and resume completeness at 100%, readiness is `(35 × 40 + 10 × 100) / 45 = 53.3%`. The denominator reflects available evidence. No overall readiness is displayed until a target role is selected.

## Technical sources

- [Scikit-learn feature extraction](https://scikit-learn.org/stable/modules/feature_extraction.html)
- [Sentence Transformers semantic textual similarity](https://www.sbert.net/docs/sentence_transformer/usage/semantic_textual_similarity.html)
- [PyMuPDF documentation](https://pymupdf.readthedocs.io/)
