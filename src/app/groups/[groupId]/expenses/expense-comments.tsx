'use client'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { useActiveUser } from '@/lib/hooks'
import { trpc } from '@/trpc/client'
import { useLocale, useTranslations } from 'next-intl'
import { FormEvent, useState } from 'react'

const MAX_COMMENT_LENGTH = 500

export function ExpenseComments({
  groupId,
  expenseId,
}: {
  groupId: string
  expenseId: string
}) {
  const t = useTranslations('ExpenseComments')
  const locale = useLocale()
  const activeParticipantId = useActiveUser(groupId)
  const participantId =
    activeParticipantId === 'None' ? null : activeParticipantId
  const [content, setContent] = useState('')
  const [error, setError] = useState(false)
  const utils = trpc.useUtils()
  const queryInput = { groupId, expenseId }
  const { data, isLoading, isError } =
    trpc.groups.expenses.comments.list.useQuery(queryInput)
  const { mutateAsync, isPending } =
    trpc.groups.expenses.comments.create.useMutation()

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!participantId || !content.trim() || isPending) return

    setError(false)
    try {
      const result = await mutateAsync({
        ...queryInput,
        participantId,
        content,
      })
      utils.groups.expenses.comments.list.setData(queryInput, result)
      setContent('')
    } catch {
      setError(true)
    }
  }

  const dateFormatter = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })

  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle>{t('title')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <p className="text-sm text-muted-foreground">{t('loading')}</p>
        ) : isError ? (
          <Alert variant="destructive">
            <AlertDescription>{t('loadError')}</AlertDescription>
          </Alert>
        ) : data?.comments.length ? (
          <ol className="space-y-4" aria-label={t('title')}>
            {data.comments.map((comment) => (
              <li key={comment.id} className="border-b pb-3 last:border-0">
                <p className="text-sm font-medium">
                  {comment.author.name}
                  <span className="font-normal text-muted-foreground">
                    {' · '}
                    {dateFormatter.format(new Date(comment.createdAt))}
                  </span>
                </p>
                <p className="mt-1 whitespace-pre-wrap text-sm">
                  {comment.content}
                </p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-muted-foreground">{t('empty')}</p>
        )}

        <form onSubmit={submit} className="space-y-2">
          <label htmlFor="expense-comment" className="sr-only">
            {t('inputLabel')}
          </label>
          <Textarea
            id="expense-comment"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            maxLength={MAX_COMMENT_LENGTH}
            placeholder={t('placeholder')}
            disabled={!participantId || isPending}
            aria-describedby="expense-comment-count"
          />
          <div className="flex items-center justify-between gap-4">
            <p
              id="expense-comment-count"
              className="text-xs text-muted-foreground"
              aria-live="polite"
            >
              {t('characterCount', { count: content.length })}
            </p>
            <Button
              type="submit"
              disabled={
                !participantId ||
                !content.trim() ||
                content.length > MAX_COMMENT_LENGTH ||
                isPending
              }
            >
              {isPending ? t('submitting') : t('submit')}
            </Button>
          </div>
          {!participantId && (
            <p className="text-sm text-muted-foreground">{t('selectUser')}</p>
          )}
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{t('submitError')}</AlertDescription>
            </Alert>
          )}
        </form>
      </CardContent>
    </Card>
  )
}
