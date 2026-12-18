const afternoon = 'afternoon'

export function suggestPlanChanges(plan, input, t) {
  const finalDay = plan.days.at(-1)
  const flexibleDay = plan.days.length > 2 ? plan.days[1] : plan.days[0]
  const rainyDay = plan.days.length > 3 ? plan.days[2] : flexibleDay
  const restText =
    input.companions === 'family'
      ? 'Keep this afternoon close to your base, with room for a meal, a rest and an early return.'
      : 'Keep this afternoon open for a slow meal or a short walk near your base.'
  const rainText =
    input.interests.includes('Art & museums') || input.style === 'culture'
      ? 'Pick a museum near your morning stop. Check opening hours, timed entry and the route before leaving.'
      : 'Choose an indoor stop that fits your interests near the morning activity. Check hours and access first.'
  const lateArrival = input.safety.includes('Avoid late arrivals')
  return [
    ...(plan.days.length > 1
      ? [
          {
            id: 'arrival',
            title: t(lateArrival ? 'Protect an early arrival' : 'Make arrival easier'),
            reason: t('Keep the first evening flexible while you settle in.'),
            label: dayLabel(plan.days[0], 'Evening', t),
            day: 1,
            period: 'evening',
            before: plan.days[0].evening,
            after: t(
              lateArrival
                ? 'Aim to arrive and check in before evening. Confirm reception hours and arrange the return route in advance.'
                : 'Save your booking, address and transfer details offline. Choose an easy dinner near your accommodation if time allows.'
            ),
            maxLength: 600
          }
        ]
      : []),
    ...(plan.days.length > 2
      ? [
          {
            id: 'rest',
            title: t('Leave a quieter afternoon'),
            reason: t('A lighter day leaves time to rest and absorb delays.'),
            label: dayLabel(flexibleDay, 'Afternoon', t),
            day: flexibleDay.day,
            period: afternoon,
            before: flexibleDay.afternoon,
            after: t(restText),
            maxLength: 600
          }
        ]
      : []),
    ...(plan.days.length > 3
      ? [
          {
            id: 'rain',
            title: t('Prepare an indoor alternative'),
            reason: t('Keep the afternoon useful if rain affects your outdoor plans.'),
            label: dayLabel(rainyDay, 'Afternoon', t),
            day: rainyDay.day,
            period: afternoon,
            before: rainyDay.afternoon,
            after: t(rainText),
            maxLength: 600
          }
        ]
      : []),
    {
      id: 'budget',
      title: t('Compare the full cost'),
      reason: t('Include the expenses that are easy to miss before booking.'),
      label: t('Budget overview'),
      before: plan.budget,
      after:
        plan.budget +
        ' ' +
        t(
          input.budget === 'budget'
            ? 'Compare free activities, public transport and lodging with kitchen access. Include applicable fees and emergency funds.'
            : 'Check whether lodging taxes, baggage, transfers and insurance are included. Keep a separate contingency.'
        ),
      maxLength: 1000
    },
    {
      id: 'departure',
      title: t('Leave room for departure'),
      reason: t('Work back from your confirmed departure.'),
      label: dayLabel(finalDay, 'Morning', t),
      day: finalDay.day,
      period: 'morning',
      before: finalDay.morning,
      after: t(
        plan.days.length === 1
          ? 'Check arrival and departure times together. Keep a buffer for luggage and transfers before adding an activity.'
          : 'Confirm the terminal, operator check-in guidance and transfer. Choose an optional stop only if it fits the time left.'
      ),
      maxLength: 600
    }
  ].filter((suggestion) => suggestion.before !== suggestion.after)
}

function dayLabel(day, period, t) {
  return `${t('Day {n}', { n: day.day })} · ${t(period)}`
}

export function applyPlanChanges(plan, suggestions, decisions = {}) {
  const next = { ...plan, days: plan.days.map((day) => ({ ...day })) }
  for (const { id, day, period, after, maxLength } of suggestions) {
    const decision = decisions[id]
    if (decision?.status !== 'applied') continue
    const text = typeof decision.customText === 'string' ? decision.customText.trim() : ''
    const content = text && text.length <= maxLength ? text : after
    if (day) next.days[day - 1][period] = content
    else next.budget = content
  }
  return next
}
