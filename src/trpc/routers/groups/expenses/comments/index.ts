import { createTRPCRouter } from '@/trpc/init'
import { createExpenseCommentProcedure } from './create.procedure'
import { listExpenseCommentsProcedure } from './list.procedure'

export const expenseCommentsRouter = createTRPCRouter({
  list: listExpenseCommentsProcedure,
  create: createExpenseCommentProcedure,
})
