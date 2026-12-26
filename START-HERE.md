# How to use this kit

1. Make an empty folder `santhana-lakshmi`, unzip this kit into it (keep the hidden `.github` folder), open it in VS Code.
2. Install Node LTS, pnpm, Git and PostgreSQL. Run `git init` and commit the kit.
3. Open Copilot Chat in **Agent** mode. For each session start a **new chat** and type:

   > Read docs/sessions/session-01.md and carry it out. Follow .github/copilot-instructions.md. Show your plan first, then implement. Stop at the end of this session.

4. When it says it is finished, check it yourself:

   > Go through the "Done when" list in this session file. For each item show the command or test that proves it. Say clearly which items are not proven.

5. Run the app and click through it. Read `docs/learning/session-NN.md`. Commit. Then start the next session.

## If something goes wrong
- Stopped halfway: new chat, "Continue session NN. Read docs/PROGRESS.md and check the code first."
- Error: paste the full error and say "Find the root cause before changing code. Do not disable checks or tests."
- A session is too big: ask it to split the session into parts and do part 1 only.
- Broke working code: go back to your last commit instead of piling fixes on top.

## Order and checkpoints
- 01-04: backend base. Do not move on while permission tests fail.
- 05-12: website. After 12 you have a complete, demonstrable web system.
- 13-15: mobile. 16-17: hardening and documentation.
- If time is short, finish 01-12 properly instead of rushing all 17.

Before any real patient data is used, the system needs institutional, legal and clinical review.
