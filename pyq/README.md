# GATE CSE Mathematics & General Aptitude PYQ Database (2000–2026)

This directory contains the standalone, verified PYQ JSON database used by the web application. It is intentionally separated from `src/` so new verified questions or corrections can be added without modifying frontend code.

## Directory Layout

- `manifest.json` — Master index for all 27 years (`2000`–`2026`), subject totals, type totals, and availability metadata.
- `years/<year>.json` — Dedicated question set for each year (`2000.json` through `2026.json`).
- `images/` — Locally cached diagrams/figures referenced by questions and explanations.
- `schema.json` — JSON Schema defining the required structure for year files and question records.

## Source & Scope

- **Primary Source**: PracticePaper (`https://practicepaper.in/gate-cse/topic-wise-practice-of-gate-cse-previous-year-papers`)
- **Included Subjects ONLY**:
  1. `Engineering Mathematics`
  2. `Discrete Mathematics`
  3. `General Aptitude`
- **Excluded**: All core CS subjects (OS, DBMS, CN, TOC, Compiler, Algorithms, Data Structures, COA, Digital Logic, C Programming) and non-GATE-CSE exams (`GATE IT`, `ISRO CSE`).
- **Note on 2000–2009 General Aptitude**: General Aptitude was introduced into GATE from 2010 onwards, so 2000–2009 year files accurately show `0` General Aptitude questions instead of fabricating questions.

## Adding or Updating Verified Questions

1. Edit the corresponding `pyq/years/<year>.json` file (matching `pyq/schema.json`) and update counts in `pyq/manifest.json`, **or**
2. Use the in-app **Import Verified PYQs (JSON)** tool under **Performance / Analytics** to load additional verified questions into local browser storage without touching source files.
