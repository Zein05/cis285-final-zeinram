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


