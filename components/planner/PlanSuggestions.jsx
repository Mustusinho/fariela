'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { useLanguage } from '@/components/layout/LanguageProvider'

export default function PlanSuggestions({ suggestions, decisions, onDecide }) {
  const { t } = useLanguage()
  const heading = useId()
  const [announcement, setAnnouncement] = useState('')
  function decide(suggestion, decision) {
    onDecide(suggestion.id, decision)
    const message =
      decision.status === 'applied'
        ? 'Change applied to your plan.'
        : decision.status === 'skipped'
          ? 'Suggestion skipped.'
          : 'Original plan restored.'
    setAnnouncement(`${suggestion.title}. ${t(message)}`)
  }
  return (
    <section className="plan-suggestions print:hidden" aria-labelledby={heading}>
      <h2 id={heading}>{t('Improve this plan')}</h2>
      <p>
        {t('Review each suggestion before adding it. These changes are prepared on this device.')}
      </p>
      <div className="suggestion-list">
        {suggestions.map((suggestion) => (
          <Suggestion
            key={suggestion.id}
            suggestion={suggestion}
            decision={decisions[suggestion.id]}
            onDecide={(decision) => decide(suggestion, decision)}
          />
        ))}
      </div>
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </section>
  )
}

function Suggestion({ suggestion, decision, onDecide }) {
  const { locale, t } = useLanguage()
  const [edit, setEdit] = useState(null)
  const summary = useRef(null)
  const field = useRef(null)
  const { title, label, reason, before, after, maxLength } = suggestion
  const replacement = decision?.customText || after
  const editing = edit?.locale === locale
  const applied = decision?.status === 'applied'
  const skipped = decision?.status === 'skipped'
  useEffect(() => {
    if (editing) field.current?.focus()
  }, [editing])
  function respond(next) {
    onDecide(next)
    setEdit(null)
    summary.current?.focus()
  }
  function apply(event) {
    event.preventDefault()
    const value = editing ? edit.text.trim() : replacement
    if (!value) return
    respond({ status: 'applied', ...(value !== after && { customText: value }) })
  }
  return (
    <details className="suggestion-card">
      <summary ref={summary}>
        <span>
          <strong>{title}</strong>
          <small>{label}</small>
        </span>
        {(applied || skipped) && (
          <small className="suggestion-status">{t(applied ? 'Applied' : 'Skipped')}</small>
        )}
      </summary>
      <div className="suggestion-body">
        <p>{reason}</p>
        <div className="suggestion-comparison">
          <div>
            <strong>{t('Original')}</strong>
            <p>{before}</p>
          </div>
          <div>
            <strong>{t(applied ? 'In your plan' : 'Suggested change')}</strong>
            <p>{replacement}</p>
          </div>
        </div>
        <form onSubmit={apply}>
          {editing && (
            <label className="field-label mt-3">
              {t('Edit suggested text')}
              <textarea
                ref={field}
                className="input-fariela"
                rows={4}
                required
                maxLength={maxLength}
                value={edit.text}
                onChange={(event) => setEdit({ locale, text: event.target.value })}
              />
            </label>
          )}
          <div className="suggestion-actions">
            {((!applied && !skipped) || editing) && (
              <button type="submit" className="btn-primary">
                {t('Apply change')}
              </button>
            )}
            {editing && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setEdit(null)
                  summary.current?.focus()
                }}
              >
                {t('Cancel')}
              </button>
            )}
            {!editing && !skipped && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setEdit({ locale, text: replacement })}
              >
                {t('Edit suggestion')}
              </button>
            )}
            {!editing &&
              (applied || skipped ? (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => respond({ status: 'pending' })}
                >
                  {t(applied ? 'Undo change' : 'Review again')}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => respond({ status: 'skipped' })}
                >
                  {t('Skip suggestion')}
                </button>
              ))}
          </div>
        </form>
      </div>
    </details>
  )
}
