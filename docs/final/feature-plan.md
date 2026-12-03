# Feature plan: Expense Comments

## 1. Existing system (Part A)

`design/final/architecture.puml` is a high-level component view of Spliit. It shows the Browser and Next.js App Router pages/components, the browser tRPC client and `/api/trpc` fetch handler, router procedures, shared validation/domain logic in `src/lib/`, and the Prisma Client/PostgreSQL boundary. The arrows show the normal call direction, including the server-side page and route-handler paths that access shared logic or Prisma directly.

`design/final/data-model.puml` represents the current Prisma relational model: eight models, their fields and scalar types, three enums, and the declared associations with multiplicities. It distinguishes real Prisma relations from scalar ID fields such as `Activity.expenseId`. The comments feature will extend that model with an `ExpenseComment` record linked to an expense and its author participant.

The existing add-expense request starts at `src/app/groups/[groupId]/expenses/create/page.tsx` (`ExpensePage`), which renders `src/app/groups/[groupId]/expenses/create-expense-form.tsx` (`CreateExpenseForm`). That component renders `src/app/groups/[groupId]/expenses/expense-form.tsx` (`ExpenseForm`) and wires `trpc.groups.expenses.create.useMutation()`. On submit, `ExpenseForm.submit` runs via `form.handleSubmit`, validates locally with `zodResolver(expenseFormSchema)`, converts amounts/shares to minor units, and calls the wrapper's `onSubmit`; `CreateExpenseForm.onSubmit` calls the mutation with group, participant and form values. The tRPC client in `src/trpc/client.tsx` sends the request to `/api/trpc`, where `src/app/api/trpc/[trpc]/route.ts`'s `handler` dispatches to `appRouter` from `src/trpc/routers/_app.ts`. The router nests `groups` from `src/trpc/routers/groups/index.ts` and `expenses` from `src/trpc/routers/groups/expenses/index.ts`; the `create` entry is `createGroupExpenseProcedure` in `src/trpc/routers/groups/expenses/create.procedure.ts`. tRPC parses the input using `expenseFormSchema` from `src/lib/schemas.ts`, then calls `createExpense` in `src/lib/api.ts`. That function checks the group and participant membership, logs activity, then calls `prisma.expense.create` with nested paid-for shares/documents (and a recurring link when needed). `src/lib/prisma.ts` creates Prisma Client with the PostgreSQL adapter, and Prisma writes to PostgreSQL.

## 2. Existing code I will change

- `prisma/schema.prisma` — declares the PostgreSQL-backed Prisma models; add the `ExpenseComment` model and relation collections on `Expense` and `Participant`.
- `src/lib/schemas.ts` — contains shared Zod validation; add a trimmed, nonempty comment input schema with a 500-character maximum.
- `src/lib/api.ts` — contains shared Prisma-backed data operations; add a scoped comment-list/create operation that verifies the expense and author belong to the requested group, inserts a comment, and returns the updated ordered list with author names.
- `src/trpc/routers/groups/expenses/index.ts` — assembles expense procedures; register a nested comments router with list and create procedures.
- `src/app/groups/[groupId]/expenses/edit-expense-form.tsx` — loads edit-page data and wires existing expense mutations; render a separate comment panel alongside the existing expense form and pass its group and expense identifiers.
- `messages/en-US.json` — supplies English UI strings; add labels, empty state, validation/error and submission text for comments. Other locale files can fall back to English until translations are provided.
- `package.json` — defines project scripts; add the idempotent `seed:demo` command.

New implementation files: `prisma/migrations/20261203190252_add_expense_comments/migration.sql`; `src/trpc/routers/groups/expenses/comments/index.ts`; `src/trpc/routers/groups/expenses/comments/list.procedure.ts`; `src/trpc/routers/groups/expenses/comments/create.procedure.ts`; `src/app/groups/[groupId]/expenses/expense-comments.tsx`; `src/lib/expense-comments.test.ts`; and `src/scripts/seedDemo.ts`. The migration adds the table, foreign keys, cascade behavior and query index. No existing API is replaced.

## 3. Requirements

**FR-01 — View comments.** Given a participant opens an existing expense's edit page, when the page's comments query completes, then the UI shows that expense's comments in chronological order, each with the author's participant name and a localized timestamp; if there are none, it shows an empty state.

**FR-02 — Add a comment.** Given a participant is selected as the active user and enters a valid comment, when they submit it, then the comment is saved for that expense and the UI displays the updated comment list without requiring a page reload.

**FR-03 — Validate and attribute.** Given a comment is blank, whitespace-only, longer than 500 characters, or identifies a participant outside the expense's group, when the request is submitted, then it is rejected with a useful form/API error and no comment is inserted. A successful comment displays the selected participant's name and server-generated creation time.

**FR-04 — Scope comments to the expense.** Given a participant loads or submits comments with a group/expense pair that does not resolve to an expense in that group, when the request reaches the server, then the procedure returns a not-found or validation error and exposes no comments for another expense.

**NFR-01 — Backwards compatibility and performance.** Existing expense create, update, list and get operations continue to work with no comments present. Comment reads are scoped to one expense and use a single ordered query including author names; the expense record is not expanded with an unbounded comments payload in general list responses.

**Out of scope:** editing or deleting comments; file attachments; rich-text Markdown; reactions; notifications; moderation tools; pagination (the 500-character cap and expected small per-expense volume make an initial full list appropriate).

## 4. Design

**Data model and migration.** Add this model in `prisma/schema.prisma`:

```prisma
model ExpenseComment {
  id            String      @id
  expense       Expense     @relation(fields: [expenseId], references: [id], onDelete: Cascade)
  expenseId     String
  author        Participant @relation(fields: [authorId], references: [id], onDelete: Cascade)
  authorId      String
  content       String      @db.VarChar(500)
  createdAt     DateTime    @default(now())

  @@index([expenseId, createdAt])
}
```

Add `comments ExpenseComment[]` to `Expense` and `expenseComments ExpenseComment[]` to `Participant`. Each comment belongs to exactly one expense and one author; each expense and participant may have zero or many comments. Cascading deletes prevent comments remaining when their expense or participant is removed. The migration folder uses the Prisma timestamp prefix and the name `add_expense_comments`; it creates the table, both foreign keys and the `(expenseId, createdAt)` index. IDs use the existing application `randomId()` convention; timestamps are generated by the database default.

**tRPC and validation.** Add `expenseCommentCreateSchema` to `src/lib/schemas.ts`, using `z.object` with `groupId`, `expenseId`, `participantId` bounded to the existing identifier limit and `content: z.string().trim().min(1).max(500)`. The list input schema accepts bounded `groupId` and `expenseId`. Add `groups.expenses.comments.list` query and `groups.expenses.comments.create` mutation. Both check that the expense belongs to the supplied group; creation additionally checks the participant belongs to that group. The active participant ID is supplied by the current local active-user selection (`useActiveUser`); as in the existing no-account application, it is a participant identity rather than an authenticated account credential. The create operation inserts with `createdAt` from the database, then returns the complete ordered comment list with `author.name`. The client replaces or invalidates the comments query after success. Errors leave the draft available for correction.

**UI.** Add `ExpenseComments` as a client component outside the `ExpenseForm`'s `<form>` to avoid nested forms. In `EditExpenseForm`, render it next to/below the existing expense editor once group and expense data are loaded. It queries the list, reads the selected active participant through useActiveUser as author, shows a textarea with a live 500-character count and a disabled-until-valid “Add comment” button, displays loading/empty/error states, and renders each row with author, localized timestamp and plain-text content. On submit, call the create mutation and display its returned list. Keep the panel exclusive to the edit route; creating a new expense does not have a persisted expense ID yet.

```text
┌──────────────────────────────────────┐
│ Edit expense                         │
│ [ existing expense fields ... ]      │
│ [ Save expense ]                     │
└──────────────────────────────────────┘

┌──────────────────────────────────────┐
│ Comments                             │
│ [ Alex · Dec 3, 2026, 10:42 AM ]     │
│   We split the parking separately.   │
│ [ comment text                    ]  │
│                         0 / 500      │
│ [ Add comment ]                      │
└──────────────────────────────────────┘
```

The interaction sequence, from UI submission through tRPC/Zod, Prisma insertion, and returning the refreshed list, is shown in [`design/final/sequence.puml`](../../design/final/sequence.puml).

## Test results

| Requirement | Test                                                                                                                                    | Pass/Fail |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| FR-01       | `src/lib/expense-comments.test.ts` — scoped listing returns ordered comments with author and timestamp fields                           | Pass      |
| FR-02       | `src/lib/expense-comments.test.ts` — successful comment creation returns the refreshed list                                             | Pass      |
| FR-03       | `src/lib/expense-comments.test.ts` — schema rejects blank/overlong input and data layer rejects an author outside the group             | Pass      |
| FR-04       | `src/lib/expense-comments.test.ts` — mismatched group is rejected for both list and create before insertion                             | Pass      |
| NFR-01      | `src/lib/expense-comments.test.ts` — listing uses one scoped ordered relation query; existing `src/lib/api.test.ts` regression coverage | Pass      |

Verification run: `npm test` passed (44 suites, 522 tests across both configured timezone projects); `npm run check-types` passed; `npx prisma migrate dev --name add_expense_comments` applied the migration. `npm run seed:demo` passed twice against the configured PostgreSQL database, confirming the upsert-based seed can be rerun. The new UI is wired to the tested list/create procedures; no browser UI test was added.
