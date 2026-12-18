import { checklistPlan } from './trip-fallback.mjs'
import { destinations } from './destinations'
import { localizedCountry } from './language.mjs'
import siteCopy from './site-copy.mjs'
import strings from './strings.mjs'

const normalized = (name) => name.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')

// Match across languages so changing the UI never loses the chosen city.
// A conflicting country must not silently produce a guide for another place.
function guideFor({ destination, country }) {
  const name = normalized(destination)
  const region = normalized(country)
  return destinations.find((d) => {
    const aliases = strings[d.name] || siteCopy[d.name] || []
    return (
      [d.name, d.slug, ...aliases].some((alias) => normalized(alias) === name) &&
      (!region ||
        ['en', 'es', 'ka'].some(
          (language) => normalized(localizedCountry(d.country, language)) === region
        ))
    )
  })
}

export function localPlan(input, t) {
  const guide = guideFor(input)
  const place = guide ? t(guide.name) : input.destination
  const plan = checklistPlan({ ...input, destination: place })
  const title = t('Preparation checklist for {place} · {n} days', { place, n: plan.days.length })
  plan.overview =
    title +
    ' — ' +
    (guide
      ? t(guide.lead)
      : t('No matching city guide. This checklist covers general preparation.'))
  if (input.budget === 'budget') {
    plan.budget +=
      ' ' + t('Keep a free half-day and compare public transport with the cost of each transfer.')
  }
  if (!guide) return plan
  plan.arrival.unshift(t(guide.arrival))
  plan.areas = guide.areas.map((area) => t(area))
  plan.verification.push(...guide.considerations.map((item) => t(item)))
  // Reserve arrival and departure. Keep ideas that don't fit as alternatives.
  const availableDays = plan.days.slice(1, -1)
  guide.experiences.forEach((idea, index) => {
    const day = availableDays[index]
    if (day) day.morning = t(idea)
    else plan.food.push(t(idea))
  })
  return plan
}
