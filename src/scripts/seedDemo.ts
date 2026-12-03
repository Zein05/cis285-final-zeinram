import 'dotenv/config'
import { PrismaClient } from '@/generated/prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

const connectionString = process.env.POSTGRES_PRISMA_URL
if (!connectionString) {
  throw new Error('POSTGRES_PRISMA_URL is required to seed demo data')
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
})

const groupId = 'final-demo'
const participants = [
  { id: 'final-demo-alex', name: 'Alex' },
  { id: 'final-demo-jamie', name: 'Jamie' },
  { id: 'final-demo-sam', name: 'Sam' },
]

const expenses = [
  {
    id: 'final-demo-coffee',
    title: 'Coffee and pastries',
    amount: 2450,
    paidById: participants[0].id,
    expenseDate: new Date('2026-11-28T00:00:00.000Z'),
    paidFor: participants.map(({ id }) => ({ participantId: id, shares: 1 })),
  },
  {
    id: 'final-demo-groceries',
    title: 'Groceries for the cabin',
    amount: 8625,
    paidById: participants[1].id,
    expenseDate: new Date('2026-11-29T00:00:00.000Z'),
    paidFor: participants.map(({ id }) => ({ participantId: id, shares: 1 })),
  },
  {
    id: 'final-demo-parking',
    title: 'Parking',
    amount: 1800,
    paidById: participants[2].id,
    expenseDate: new Date('2026-11-30T00:00:00.000Z'),
    paidFor: participants
      .slice(0, 2)
      .map(({ id }) => ({ participantId: id, shares: 1 })),
  },
]

const comments = [
  {
    id: 'final-demo-comment-coffee-alex',
    expenseId: expenses[0].id,
    authorId: participants[0].id,
    content: 'The pastries were included in this total.',
  },
  {
    id: 'final-demo-comment-coffee-jamie',
    expenseId: expenses[0].id,
    authorId: participants[1].id,
    content: 'I will bring the coffee beans next time.',
  },
  {
    id: 'final-demo-comment-groceries-sam',
    expenseId: expenses[1].id,
    authorId: participants[2].id,
    content: 'Receipt is in the shared folder.',
  },
  {
    id: 'final-demo-comment-parking-alex',
    expenseId: expenses[2].id,
    authorId: participants[0].id,
    content: 'This one was split between Alex and Jamie.',
  },
]

async function seedDemo() {
  await prisma.group.upsert({
    where: { id: groupId },
    create: { id: groupId, name: 'Spliit Feature Demo', currency: '$' },
    update: { name: 'Spliit Feature Demo', currency: '$' },
  })

  for (const participant of participants) {
    await prisma.participant.upsert({
      where: { id: participant.id },
      create: { ...participant, groupId },
      update: { ...participant, groupId },
    })
  }

  for (const expense of expenses) {
    await prisma.expense.upsert({
      where: { id: expense.id },
      create: {
        ...expense,
        categoryId: 0,
        groupId,
        paidFor: { createMany: { data: expense.paidFor } },
      },
      update: {
        title: expense.title,
        amount: expense.amount,
        paidById: expense.paidById,
        expenseDate: expense.expenseDate,
      },
    })
  }

  for (const comment of comments) {
    await prisma.expenseComment.upsert({
      where: { id: comment.id },
      create: comment,
      update: {
        expenseId: comment.expenseId,
        authorId: comment.authorId,
        content: comment.content,
      },
    })
  }

  console.log(`Seeded demo group: ${groupId}`)
}

seedDemo()
  .catch((error: unknown) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(async () => prisma.$disconnect())
