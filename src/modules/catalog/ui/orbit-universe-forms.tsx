'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { ConfirmAction } from '@/modules/orbits/ui/confirm-action'
import { Button } from '@/ui/button'
import { callApi } from '@/ui/client-api'
import { COVERS, type CoverName } from '@/ui/cover-names'
import { Failure } from '@/ui/failure'
import { useToast } from '@/ui/feedback'
import { TextField } from '@/ui/fields'
import { UniverseCover } from '@/ui/universe-cover'
import { useForm } from '@/ui/use-form'
import { DESCRIPTION_MAX, NAME_MAX, itemSchema, universeSchema } from '../orbit-rules'
import type { OrbitItem } from '../orbit-universes'
import { buttonClass } from '@/ui/button'

const universeFields = {
  name: universeSchema.shape.name,
  description: universeSchema.shape.description.unwrap(),
  cover: universeSchema.shape.cover,
}
const itemFields = { title: itemSchema.shape.title, description: universeFields.description }

type UniverseFormProps = {
  orbitId: string
  /** Sem ele, cria um universo novo e abre a página dele. */
  universe?: { id: string; name: string; description: string; cover: CoverName }
  onDone?: () => void
}

/** Nome, descrição e capa. Quem cria escolhe a capa numa lista de desenhos, sem envio de foto. */
export function UniverseForm({ orbitId, universe, onDone }: UniverseFormProps) {
  const t = useTranslations('universes')
  const router = useRouter()
  const toast = useToast()
  const { busy, failure, invalid, formProps } = useForm(universeFields, async (values) => {
    const { code, data } = universe
      ? await callApi(`/orbits/${orbitId}/universes/edit`, { ...values, universeId: universe.id })
      : await callApi(`/orbits/${orbitId}/universes`, values)
    if (code) return code
    if (universe) {
      toast(t('saved'))
      onDone?.()
      router.refresh()
    } else router.push(`/orbitas/${orbitId}/universos/${data.id as string}`)
  })
  return (
    <form className="grid max-w-xl gap-6" {...formProps}>
      <TextField
        name="name"
        label={t('fields.name')}
        hint={t('fields.nameHint', { max: NAME_MAX })}
        defaultValue={universe?.name}
        maxLength={NAME_MAX}
        error={invalid.includes('name') ? t('fields.nameError', { max: NAME_MAX }) : undefined}
      />
      <TextField
        multiline
        name="description"
        label={t('fields.description')}
        hint={t('fields.descriptionHint', { max: DESCRIPTION_MAX })}
        defaultValue={universe?.description}
        error={
          invalid.includes('description')
            ? t('fields.descriptionError', { max: DESCRIPTION_MAX })
            : undefined
        }
      />
      <fieldset>
        <legend className="mb-4 font-bold">{t('fields.cover')}</legend>
        <div className="grid grid-cols-4 gap-4 sm:max-w-md">
          {COVERS.map((cover, index) => (
            <label key={cover} className="cover-choice">
              <input
                type="radio"
                name="cover"
                value={cover}
                defaultChecked={universe ? cover === universe.cover : index === 0}
                aria-label={t(`covers.${cover}`)}
              />
              <UniverseCover name={cover} />
            </label>
          ))}
        </div>
      </fieldset>
      <Failure code={failure} />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Button type="submit" variant="primary" busy={busy}>
          {busy ? t('busy') : universe ? t('save') : t('create')}
        </Button>
        {universe && onDone && (
          <Button variant="quiet" onClick={onDone}>
            {t('cancel')}
          </Button>
        )}
      </div>
    </form>
  )
}

/** Edição do universo, aberta só por quem o criou. */
export function EditUniverse(props: Required<Pick<UniverseFormProps, 'orbitId' | 'universe'>>) {
  const t = useTranslations('universes')
  const [open, setOpen] = useState(false)
  if (!open) return <Button onClick={() => setOpen(true)}>{t('edit')}</Button>
  return <UniverseForm {...props} onDone={() => setOpen(false)} />
}

type ItemFormProps = {
  orbitId: string
  universeId: string
  /** Sem ele, adiciona um item ao fim da lista. */
  item?: OrbitItem
  onDone?: () => void
}

export function ItemForm({ orbitId, universeId, item, onDone }: ItemFormProps) {
  const t = useTranslations('universes')
  const router = useRouter()
  const toast = useToast()
  const [round, setRound] = useState(0)
  const { busy, failure, invalid, formProps } = useForm(itemFields, async (values) => {
    const { code } = item
      ? await callApi(`/orbits/${orbitId}/universes/items/edit`, { ...values, itemId: item.id })
      : await callApi(`/orbits/${orbitId}/universes/items`, { ...values, universeId })
    if (code) return code
    toast(item ? t('items.saved') : t('items.added'))
    // Limpa o formulário para o próximo item.
    if (!item) setRound((last) => last + 1)
    onDone?.()
    router.refresh()
  })
  return (
    <form key={round} className="grid max-w-xl gap-5" {...formProps}>
      <TextField
        name="title"
        label={t('items.title')}
        hint={t('fields.nameHint', { max: NAME_MAX })}
        defaultValue={item?.title}
        maxLength={NAME_MAX}
        error={invalid.includes('title') ? t('fields.nameError', { max: NAME_MAX }) : undefined}
      />
      <TextField
        multiline
        name="description"
        label={t('items.description')}
        hint={t('fields.descriptionHint', { max: DESCRIPTION_MAX })}
        defaultValue={item?.description}
        error={
          invalid.includes('description')
            ? t('fields.descriptionError', { max: DESCRIPTION_MAX })
            : undefined
        }
      />
      <Failure code={failure} />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Button type="submit" variant={item ? 'primary' : 'default'} busy={busy}>
          {busy ? t('busy') : item ? t('save') : t('items.add')}
        </Button>
        {item && onDone && (
          <Button variant="quiet" onClick={onDone}>
            {t('cancel')}
          </Button>
        )}
      </div>
    </form>
  )
}

type ItemRowProps = {
  orbitId: string
  universeId: string
  item: OrbitItem
  first: boolean
  last: boolean
  other: string
}

/**
 * Um item da lista. Os dois mudam a ordem; editar e apagar são só de quem criou. Nada aqui diz se
 * alguém votou no item.
 */
export function ItemRow({ orbitId, universeId, item, first, last, other }: ItemRowProps) {
  const t = useTranslations('universes')
  const router = useRouter()
  const [editing, setEditing] = useState(false)
  const [moving, setMoving] = useState(false)
  const [failure, setFailure] = useState<string>()
  const move = async (direction: 'up' | 'down') => {
    if (moving) return
    setMoving(true)
    setFailure(undefined)
    const { code } = await callApi(`/orbits/${orbitId}/universes/items/move`, {
      itemId: item.id,
      direction,
    })
    setMoving(false)
    if (code) return setFailure(code)
    router.refresh()
  }
  if (editing)
    return (
      <li className="universe-item">
        <ItemForm
          orbitId={orbitId}
          universeId={universeId}
          item={item}
          onDone={() => setEditing(false)}
        />
      </li>
    )
  return (
    <li className="universe-item">
      <div className="grid min-w-0 gap-1">
        <p className="font-bold break-words">{item.title}</p>
        {item.description && <p className="break-words whitespace-pre-wrap">{item.description}</p>}
        <p className="text-(length:--text-sm) text-muted">
          {item.mine ? t('items.byMe') : t('items.byOther', { name: other })}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button
          variant="quiet"
          aria-label={t('items.up', { title: item.title })}
          disabled={first}
          busy={moving}
          onClick={() => move('up')}
        >
          {t('items.upShort')}
        </Button>
        <Button
          variant="quiet"
          aria-label={t('items.down', { title: item.title })}
          disabled={last}
          busy={moving}
          onClick={() => move('down')}
        >
          {t('items.downShort')}
        </Button>
        {item.mine ? (
          <>
            <Button variant="quiet" onClick={() => setEditing(true)}>
              {t('items.edit')}
            </Button>
            <ConfirmAction
              quiet
              texts={{
                open: t('items.remove'),
                title: t('items.removeTitle', { title: item.title }),
                body: t('items.removeBody'),
                confirm: t('items.removeConfirm'),
                keep: t('keep'),
              }}
              path={`/orbits/${orbitId}/universes/items/remove`}
              payload={{ itemId: item.id }}
              onDone={() => router.refresh()}
            />
          </>
        ) : (
          <Link
            className={buttonClass('quiet')}
            href={`/orbitas/${orbitId}/denunciar?trecho=${item.id}`}
          >
            {t('items.report')}
          </Link>
        )}
      </div>
      <Failure code={failure} />
    </li>
  )
}

type RemoveUniverseProps = { orbitId: string; universeId: string; name: string; others: number }

/** Só quem criou. Diz quantos itens da outra pessoa vão junto. */
export function RemoveUniverse({ orbitId, universeId, name, others }: RemoveUniverseProps) {
  const t = useTranslations('universes')
  const router = useRouter()
  const toast = useToast()
  return (
    <ConfirmAction
      texts={{
        open: t('remove'),
        title: t('removeTitle', { name }),
        body: t('removeBody', { others }),
        confirm: t('removeConfirm'),
        keep: t('keep'),
      }}
      path={`/orbits/${orbitId}/universes/remove`}
      payload={{ universeId }}
      onDone={() => {
        toast(t('removed'))
        router.replace(`/orbitas/${orbitId}/universos`)
        router.refresh()
      }}
    />
  )
}
