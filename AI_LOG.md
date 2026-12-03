Prompt 1 (for Architecture Diagram):
Inspect the codebase structure across src/app/, src/components/, src/trpc/routers/, src/lib/ (including schemas.ts and prisma.ts), prisma/schema.prisma, and PostgreSQL. Create a valid PlantUML component diagram in design/final/architecture.puml showing how the existing Spliit system works: the Browser, Next.js pages and components, the tRPC API layer, shared logic/validation in src/lib/, Prisma ORM, and the PostgreSQL database, with clear directional arrows showing which layer calls which.

Codex Output:
Created the PlantUML component diagram at design/final/architecture.puml. It shows the Browserm Next.js routes and components, tRPC request flowm, shared validationa nd logic, Prisma, and postgreSQL with directional call arrows.


Prompt 2 (for Data Model Diagram):
Read prisma/schema.prisma completely and create a valid PlantUML class diagram in design/final/data-model.puml. Include every model (Group, Participant, Expense, ExpensePaidFor, Category, ExpenseDocument, RecurringExpenseLink, Activity) with their main fields and types, all enums (SplitMode, RecurrenceRule, ActivityType), and all relationships with accurate multiplicities (e.g., 1 to 0..* between Group and Expense).

Codex Output:
Created design/final/data-model.puml with all eight models, their fiels and types, all three enums, and declared Prisma relationships with multiplicities. It notes optional scalar IDs where the schema does not declare a relation.


Prompt 3 (for Request Trace & Explanations):
Trace the exact end-to-end flow of "add an expense" in the existing codebase, starting from the React form component/page, through the tRPC mutation procedure and Zod schema validation in src/lib/schemas.ts, to the Prisma database write. List the exact file paths and function names involved, and write a concise paragraph explaining architecture.puml and a concise paragraph explaining data-model.puml.

Codex Output:
Identified the exact React form component, tRPC mutation, Zod validation schema, and Prisma database write files, plus drafted the explanations for Section 1 of the feature plan.


Prompt 4 (for Feature Plan & Sequence Diagram):
We are adding an "Expense comments" feature to Spliit: on the expense edit page, participants can add and view short comments, each displaying the author's name and timestamp. First, inspect the existing codebase—specifically prisma/schema.prisma, the expense edit page under src/app/groups/[groupId]/expenses/[expenseId]/edit/, the tRPC expense router under src/trpc/routers/, and src/lib/schemas.ts. Then create two files:
1. design/final/sequence.puml: A valid PlantUML sequence diagram showing a participant submitting a new expense comment from the UI -> tRPC mutation -> Zod validation -> Prisma database insert -> returning the updated comment list to the UI.
2. docs/final/feature-plan.md: A detailed 2–3 page feature plan following this exact outline:
# Feature plan: Expense Comments
## 1. Existing system (Part A) (Include a one-paragraph explanation of design/final/architecture.puml, a one-paragraph explanation of design/final/data-model.puml, and the end-to-end request trace of "add an expense" from the React form to the database naming the actual files.)
## 2. Existing code I will change (List the exact existing files we will modify and one sentence on what each file does.)
## 3. Requirements (Include FR-01 through FR-04 with Given / When / Then acceptance criteria, NFR-01 for backwards compatibility/performance, and an Out of scope list such as editing/deleting comments, file attachments, or rich-text markdown.)
## 4. Design (Specify the new ExpenseComment Prisma model, fields, relations, and planned migration name e.g. add_expense_comments; the new tRPC procedures and Zod input validation; the UI changes on the expense edit page including an ASCII wireframe sketch; and a reference to design/final/sequence.puml.)

Codex Output:
Generated docs/final/feature-plan.md (covering existing system trace, impacted files, FR-01–FR-04, NFR-01, and full-stack design) and design/final/sequence.puml

Note:
Gemini reviewed docs/final/feature-plan.md to verify rubric alignment, UI wireframe completeness, and randomId() consistency.


Prompt 5 (for Implementation, Migration, Seed Script & Tests):
You are working in a GitHub Codespace on my copy of Spliit (Next.js, TypeScript, tRPC, Prisma, PostgreSQL), on the current branch feature/zeinram-final. Do not create branches. Do not commit or push.
Read docs/final/feature-plan.md, then inspect the files it lists. Implement the Expense Comments feature exactly as planned:
- Follow existing patterns: tRPC procedures in src/trpc/routers, zod validation in src/lib/schemas.ts, shadcn/ui components, and UI text in messages/en-US.json.
- Update prisma/schema.prisma with ExpenseComment (using randomId() for IDs as planned) and create the migration yourself using: npx prisma migrate dev --name add_expense_comments. Never edit old migrations.
- Validate all inputs on the server (ensuring group, expense, and author participant all match the same group). Do not modify .devcontainer/.
- Write at least 3 Jest unit tests (*.test.ts next to the new code, e.g., testing schema validation, scoped comment creation/listing, and invalid participant/expense rejection), run them, and make them pass.
- Add an idempotent script "seed:demo" in package.json (using upsert so it can be run multiple times safely) that creates a demo group with id "final-demo", 3 participants, and a few expenses that include sample comments showcasing the feature.
Then run npm test and npm run check-types, fix any problems you caused, and report what you changed and the test results. Do not claim a test passed unless you ran it.
Finally, add a "Test results" table (columns: Requirement | Test | Pass/Fail) to docs/final/feature-plan.md mapping FR-01 through FR-04 and NFR-01 to your tests, and list the files I need to commit.

Codex Output:
Implemented ExpenseComment Prisma model + add_expense_comments migration, tRPC comments.list/comments.create procedures, ExpenseComments UI panel on the edit expense page, idempotent npm run seed:demo script, 3+ Jest unit tests, and updated docs/final/feature-plan.md with the Test Results table


