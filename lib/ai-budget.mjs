// One atomic reservation per upstream attempt. Even failed requests consume a slot.
// Bound text by UTF-8 bytes (byte-level tokens), with room for message framing.
// At Luna standard rates: 26k input + 5.2k output <= $0.0052; 800 <= $4.16.
export async function guardedCompletion({
  db,
  client,
  model,
  messages,
  tokens,
  json = false,
  now = new Date()
}) {
  if (
    !db ||
    model !== 'gpt-6-luna' ||
    !Number.isInteger(tokens) ||
    tokens < 1 ||
    tokens > 5200 ||
    messages.length > 13 ||
    new TextEncoder().encode(JSON.stringify(messages)).length > 24000
  )
    throw new Error('AI request outside budget')
  const { data, error } = await db.rpc('consume_rate_limit', {
    p_key: 'fariela:ai:' + now.toISOString().slice(0, 7),
    p_limit: 800,
    p_window: 32 * 86400
  })
  if (error || data !== true) throw new Error('AI budget unavailable')
  return client.chat.completions.create({
    model,
    messages,
    store: false,
    service_tier: 'default',
    max_completion_tokens: tokens,
    reasoning_effort: tokens > 1800 ? 'low' : 'none',
    ...(json ? { response_format: { type: 'json_object' } } : {})
  })
}
