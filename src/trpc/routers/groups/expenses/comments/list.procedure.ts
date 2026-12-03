import {
  ExpenseCommentExpenseNotFoundError,
  getExpenseComments,
} from '@/lib/api'
import { expenseCommentListSchema } from '@/lib/schemas'
import { baseProcedure } from '@/trpc/init'
import { TRPCError } from '@trpc/server'

export const listExpenseCommentsProcedure = baseProcedure
  .input(expenseCommentListSchema)
  .query(async ({ input: { groupId, expenseId } }) => {
    try {
      return { comments: await getExpenseComments(groupId, expenseId) }
    } catch (error) {
      if (error instanceof ExpenseCommentExpenseNotFoundError) {
        throw new TRPCError({ code: 'NOT_FOUND', message: error.message })
      }
      throw error
    }
  })
