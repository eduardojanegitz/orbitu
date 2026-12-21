'use client'

import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { z } from 'zod'
import { Button } from '@/ui/button'
import { callApi } from '@/ui/client-api'
import { Failure } from '@/ui/failure'
import { useToast } from '@/ui/feedback'
import { RadioGroup, SelectField, TextField } from '@/ui/fields'
import { useForm } from '@/ui/use-form'
import { KINDS } from '../rules'

/** Um botão que envia um corpo fixo, avisa e recarrega a tela. */
export function ActionButton({
  path,
  body = {},
  label,
  done,
  variant = 'default',
}: {
  path: string
  body?: Record<string, unknown>
  label: string
  done: string
  variant?: 'default' | 'primary' | 'danger' | 'quiet'
}) {
  const toast = useToast()
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string>()
  return (
    <div className="grid gap-2">
      <Button
        variant={variant}
        busy={busy}
        onClick={async () => {
          setBusy(true)
          setFailure(undefined)
          const { code } = await callApi(path, body)
          setBusy(false)
          if (code) return setFailure(code)
          toast(done)
          router.refresh()
        }}
      >
        {label}
      </Button>
      <Failure code={failure} />
    </div>
  )
}

type Result = {
  tmdbId: number
  name: string
  originalName: string
  year: number | null
  items: number | null
  added: boolean
  tooBig: boolean
}

/** Busca no TMDB e mostra nome, ano e quantos itens viriam antes de adicionar. */
export function CatalogSearch() {
  const t = useTranslations('staff.catalog')
  const router = useRouter()
  const [results, setResults] = useState<{ kind: string; list: Result[] }>()
  const [adding, setAdding] = useState<number>()
  const [failure, setFailure] = useState<string>()
  const {
    busy,
    invalid,
    formProps,
    failure: searchFailure,
  } = useForm({ kind: z.enum(KINDS), query: z.string().trim().min(2).max(80) }, async (values) => {
    const { code, data } = await callApi('/admin/catalog/search', values)
    if (code) return code
    setResults({ kind: values.kind, list: data.results as Result[] })
  })
  const add = async (tmdbId: number) => {
    setAdding(tmdbId)
    setFailure(undefined)
    const { code, data } = await callApi('/admin/catalog/add', { kind: results!.kind, tmdbId })
    setAdding(undefined)
    if (code) return setFailure(code)
    router.push(`/admin/catalogo/${String(data.id)}`)
  }
  return (
    <div className="grid gap-5">
      <form className="grid max-w-md gap-4" {...formProps}>
        <RadioGroup
          name="kind"
          label={t('kind')}
          options={KINDS.map((kind) => ({ value: kind, label: t(`kinds.${kind}`) }))}
          error={invalid.includes('kind') ? t('chooseKind') : undefined}
        />
        <TextField
          name="query"
          autoComplete="off"
          label={t('query')}
          error={invalid.includes('query') ? t('invalidQuery') : undefined}
        />
        <Failure code={searchFailure} />
        <Button type="submit" variant="primary" busy={busy}>
          {t('search')}
        </Button>
      </form>
      {results &&
        (results.list.length ? (
          <ul className="grid list-none border-y-2 border-under p-0">
            {results.list.map((result) => (
              <li
                key={result.tmdbId}
                className="grid gap-2 border-t-2 border-under py-4 first:border-t-0"
              >
                <p className="min-w-0 wrap-anywhere">
                  <b>{result.name}</b>
                  {result.originalName !== result.name && (
                    <span className="text-muted"> ({result.originalName})</span>
                  )}
                  <br />
                  <span className="text-muted">
                    {[
                      result.year,
                      result.items !== null && t('items', { count: result.items }),
                      `TMDB ${result.tmdbId}`,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </p>
                {result.added ? (
                  <p>{t('alreadyAdded')}</p>
                ) : result.tooBig ? (
                  <p>{t('tooBig')}</p>
                ) : (
                  <Button
                    className="justify-self-start"
                    busy={adding === result.tmdbId}
                    disabled={adding !== undefined}
                    onClick={() => add(result.tmdbId)}
                  >
                    {t('add', { name: result.name })}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p>{t('noResults')}</p>
        ))}
      <Failure code={failure} />
      {adding !== undefined && <p role="status">{t('adding')}</p>}
    </div>
  )
}

export function CategoryPicker({
  universeId,
  current,
  categories,
}: {
  universeId: string
  current: string | null
  categories: { id: string; name: string }[]
}) {
  const t = useTranslations('staff.catalog')
  const toast = useToast()
  const router = useRouter()
  const { busy, failure, formProps } = useForm({ category: z.string() }, async ({ category }) => {
    const { code } = await callApi(`/admin/catalog/${universeId}/category`, {
      categoryId: category || null,
    })
    if (code) return code
    toast(t('categorySaved'))
    router.refresh()
  })
  return (
    <form className="grid max-w-md gap-4" {...formProps}>
      <SelectField name="category" label={t('category')} defaultValue={current ?? ''}>
        <option value="">{t('noCategory')}</option>
        {categories.map((category) => (
          <option key={category.id} value={category.id}>
            {category.name}
          </option>
        ))}
      </SelectField>
      <Failure code={failure} />
      <Button type="submit" busy={busy} className="justify-self-start">
        {t('saveCategory')}
      </Button>
    </form>
  )
}

/** Criar (sem `id`) ou renomear uma categoria. */
export function CategoryName({ id, name }: { id?: string; name?: string }) {
  const t = useTranslations('staff.catalog')
  const toast = useToast()
  const router = useRouter()
  const { busy, failure, invalid, formProps } = useForm(
    { name: z.string().trim().min(2).max(40) },
    async (values) => {
      const { code } = await callApi(id ? `/admin/categories/${id}` : '/admin/categories', values)
      if (code) return code
      toast(t(id ? 'renamed' : 'created'))
      router.refresh()
    },
  )
  return (
    <form className="flex flex-wrap items-end gap-3" {...formProps}>
      <TextField
        name="name"
        autoComplete="off"
        maxLength={40}
        defaultValue={name}
        label={id ? t('renameLabel', { name: name! }) : t('newCategory')}
        error={invalid.includes('name') ? t('invalidName') : undefined}
      />
      <Button type="submit" busy={busy}>
        {id ? t('rename') : t('create')}
      </Button>
      <Failure code={failure} />
    </form>
  )
}
