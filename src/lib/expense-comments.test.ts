import {
  createExpenseComment,
  ExpenseCommentAuthorNotFoundError,
  ExpenseCommentExpenseNotFoundError,
  getExpenseComments,
} from './api'
import { prisma } from './prisma'
import { expenseCommentCreateSchema } from './schemas'

jest.mock('./prisma', () => ({
  prisma: {
    expense: { findFirst: jest.fn() },
    participant: { findFirst: jest.fn() },
    expenseComment: { create: jest.fn() },
  },
}))

jest.mock('./random', () => ({ randomId: () => 'generated-comment-id' }))

describe('expense comment validation', () => {
  it('trims valid content and rejects blank or overlong comments', () => {
    expect(
      expenseCommentCreateSchema.parse({
        groupId: 'group-1',
        expenseId: 'expense-1',
        participantId: 'participant-1',
        content: '  Looks good  ',
      }).content,
    ).toBe('Looks good')

    expect(
      expenseCommentCreateSchema.safeParse({
        groupId: 'group-1',
        expenseId: 'expense-1',
        participantId: 'participant-1',
        content: '   ',
      }).success,
    ).toBe(false)
    expect(
      expenseCommentCreateSchema.safeParse({
        groupId: 'group-1',
        expenseId: 'expense-1',
        participantId: 'participant-1',
        content: 'x'.repeat(501),
      }).success,
    ).toBe(false)
  })
})

describe('expense comment persistence', () => {
  beforeEach(() => jest.clearAllMocks())

  it('lists scoped comments with authors in chronological order', async () => {
    const comments = [
      {
        id: 'comment-1',
        content: 'Thanks',
        createdAt: new Date('2026-12-01T10:00:00Z'),
        author: { id: 'participant-1', name: 'Alex' },
      },
    ]
    jest
      .mocked(prisma.expense.findFirst)
      .mockResolvedValue({ comments } as never)

    await expect(getExpenseComments('group-1', 'expense-1')).resolves.toEqual(
      comments,
    )
    expect(prisma.expense.findFirst).toHaveBeenCalledTimes(1)
    expect(prisma.expense.findFirst).toHaveBeenCalledWith({
      where: { id: 'expense-1', groupId: 'group-1' },
      select: {
        comments: {
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          include: { author: { select: { id: true, name: true } } },
        },
      },
    })
  })

  it('creates a comment for a matching participant and returns the list', async () => {
    const comments = [{ id: 'generated-comment-id', content: 'Looks good' }]
    jest
      .mocked(prisma.expense.findFirst)
      .mockResolvedValueOnce({ id: 'expense-1' } as never)
      .mockResolvedValueOnce({ comments } as never)
    jest
      .mocked(prisma.participant.findFirst)
      .mockResolvedValue({ id: 'participant-1' } as never)
    jest.mocked(prisma.expenseComment.create).mockResolvedValue({} as never)

    await expect(
      createExpenseComment(
        'group-1',
        'expense-1',
        'participant-1',
        'Looks good',
      ),
    ).resolves.toEqual(comments)
    expect(prisma.expenseComment.create).toHaveBeenCalledWith({
      data: {
        id: 'generated-comment-id',
        expenseId: 'expense-1',
        authorId: 'participant-1',
        content: 'Looks good',
      },
    })
  })

  it('rejects an expense outside the supplied group without inserting', async () => {
    jest.mocked(prisma.expense.findFirst).mockResolvedValue(null)

    await expect(
      createExpenseComment('wrong-group', 'expense-1', 'participant-1', 'Hi'),
    ).rejects.toBeInstanceOf(ExpenseCommentExpenseNotFoundError)
    expect(prisma.participant.findFirst).not.toHaveBeenCalled()
    expect(prisma.expenseComment.create).not.toHaveBeenCalled()
  })

  it('rejects listing comments for an expense outside the supplied group', async () => {
    jest.mocked(prisma.expense.findFirst).mockResolvedValue(null)

    await expect(
      getExpenseComments('wrong-group', 'expense-1'),
    ).rejects.toBeInstanceOf(ExpenseCommentExpenseNotFoundError)
    expect(prisma.expense.findFirst).toHaveBeenCalledTimes(1)
  })

  it('rejects an author who is not in the supplied group without inserting', async () => {
    jest
      .mocked(prisma.expense.findFirst)
      .mockResolvedValue({ id: 'expense-1' } as never)
    jest.mocked(prisma.participant.findFirst).mockResolvedValue(null)

    await expect(
      createExpenseComment('group-1', 'expense-1', 'outsider', 'Hi'),
    ).rejects.toBeInstanceOf(ExpenseCommentAuthorNotFoundError)
    expect(prisma.expenseComment.create).not.toHaveBeenCalled()
  })
})
