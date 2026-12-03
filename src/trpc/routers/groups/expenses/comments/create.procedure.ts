import {
  createExpenseComment,
  ExpenseCommentAuthorNotFoundError,
  ExpenseCommentExpenseNotFoundError,
} from '@/lib/api'
import { expenseCommentCreateSchema } from '@/lib/schemas'
import { baseProcedure } from '@/trpc/init'
import { TRPCError } from '@trpc/server'

export const createExpenseCommentProcedure = baseProcedure
  .input(expenseCommentCreateSchema)
  .mutation(
    async ({ input: { groupId, expenseId, participantId, content } }) => {
      try {
        return {
          comments: await createExpenseComment(
            groupId,
            expenseId,
            participantId,
            content,
          ),
        }
      } catch (error) {
        if (error instanceof ExpenseCommentExpenseNotFoundError) {
          throw new TRPCError({ code: 'NOT_FOUND', message: error.message })
        }
        if (error instanceof ExpenseCommentAuthorNotFoundError) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: error.message })
        }
        throw error
      }
    },
  )
