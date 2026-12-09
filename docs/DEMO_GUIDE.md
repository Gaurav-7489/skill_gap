# College demonstration

Allow roughly 10 minutes. Start the app with the instructions in [README](../README.md). Generate the synthetic resumes from the repository root.

```bash
.venv/bin/python scripts/create_demo_resumes.py
```

1. **Register.** Create a fresh student account. On My profile, select Backend Developer, set six study hours per week and save.
2. **Upload a resume.** Select `var/demo-resume.docx` in Resume analyzer. Show the extracted contact and education, the skills list, and the five completeness checks. Save and confirm the detected skills. Repeat with `var/demo-resume.pdf` if asked about format support.
3. **Explore careers.** Open Career explorer, review Backend Developer and point out the required and optional skills.
4. **Match a job.** Open Job matching, select Custom description, enter a title and use the text below. Run the analysis and explain the components and the effective weights. Show the sample catalogue and filters if time allows.
5. **Assess a gap.** Open Skill gap analysis, set Python to 4/5, compare the radar and skill cards, and download the PDF.
6. **Start a roadmap.** Generate the plan, complete a first-week task, and refresh the page to show persisted progress. Change weekly hours and regenerate to show retained completed work.
7. **Practice.** Start a Beginner mock interview, answer both questions in your own words, and open the report. Explain concept coverage and the heuristic limitation.
8. **Export a draft.** Open Resume builder, choose the saved job match, review the keywords and weak bullet, then import the source content, revise it, save and export.
9. **Manage an application.** Add a fictional application, switch to Board, and move it to Interview. Reopen the list and application history.
10. **Review analytics.** Open Career analytics and show the daily snapshot, available components and unassessed evidence. Open Overview to see the updated student plan.
11. **Demonstrate admin access.** Sign out and use the local admin account from README. Open Skill taxonomy, create a temporary skill, delete it and view both actions in the log.

```text
Required: Python, FastAPI, PostgreSQL.
Preferred: Docker.
```

The demonstration uses synthetic student evidence and sample listings.
