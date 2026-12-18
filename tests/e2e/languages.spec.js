const { test, expect } = require('@playwright/test')

const routes = [
  '/',
  '/destinations',
  ...['barcelona', 'paris', 'rome', 'tokyo', 'reykjavik', 'lisbon'].map(
    (city) => '/destinations/' + city
  ),
  '/globe?focus=barcelona',
  '/plan',
  '/free-kit',
  '/blog',
  '/blog/pack-light-luxe',
  '/blog/solo-female-safety-tips',
  '/blog/budget-luxury-travel',
  '/about',
  '/contact',
  '/privacy',
  '/terms',
  '/affiliate-disclosure',
  '/cookies',
  '/accessibility',
  '/thanks',
  '/missing'
]

// Fast smoke check for whole English lines leaking across both translations.
// Also run product.spec.js for specific expected translations and dynamic flows.
test('public pages fit mobile and do not repeat English copy in ES and KA', async ({
  page,
  baseURL
}) => {
  test.setTimeout(150000)
  const origin = new URL(baseURL).origin
  await page.setViewportSize({ width: 390, height: 844 })
  await page.route('**/*', (route) =>
    new URL(route.request().url()).origin === origin && route.request().method() === 'GET'
      ? route.continue()
      : route.abort()
  )
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.includes('webgl') ? null : original.call(this, type, ...args)
    }
  })
  for (const path of routes) {
    await test.step(path, async () => {
      const response = await page.goto(path)
      expect(response.status()).toBe(path === '/missing' ? 404 : 200)
      const selector = page.locator('select.language-select').first()
      const lines = async (locale) => {
        await selector.selectOption(locale)
        await expect(page.locator('html')).toHaveAttribute('lang', locale)
        await page.evaluate(() => document.fonts.ready.then(() => true))
        expect
          .soft(
            await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
            path + ' ' + locale
          )
          .toBe(true)
        return page.locator('body').evaluate((body) =>
          body.innerText
            .split('\n')
            .map((line) => line.trim())
            .filter((line) => /[a-zA-Z]{3}/.test(line) && line.length > 4)
        )
      }
      const en = await lines('en')
      const es = await lines('es')
      const ka = await lines('ka')
      const allowed = /^((© \d+ )?Fariela|English|Español|Geocoding ©.*)$/
      const unchanged = en.filter(
        (line) => es.includes(line) && ka.includes(line) && !allowed.test(line)
      )
      expect.soft(unchanged, path).toEqual([])
    })
  }
})

test('localized marketing pages render language and SEO links before JavaScript', async ({
  browser,
  baseURL
}) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false })
  try {
    let canonicalOrigin
    const headings = new Set()
    const titles = new Set()
    for (const [prefix, language] of [
      ['', 'en'],
      ['/es', 'es'],
      ['/ka', 'ka']
    ]) {
      const path = prefix + '/destinations/tokyo'
      const response = await page.goto(path)
      expect(response.status(), path).toBe(200)
      expect(response.headers()['x-robots-tag']).toMatch(/noindex/)
      await expect(page.locator('html')).toHaveAttribute('lang', language)
      headings.add(await page.locator('h1').innerText())
      titles.add(await page.title())
      const canonical = page.locator('link[rel="canonical"]')
      if (await canonical.count()) {
        const url = new URL(await canonical.getAttribute('href'))
        canonicalOrigin = url.origin
        expect(url.pathname).toBe(path)
        for (const [otherPrefix, otherLanguage] of [
          ['', 'en'],
          ['/es', 'es'],
          ['/ka', 'ka'],
          ['', 'x-default']
        ]) {
          await expect(
            page.locator(`link[rel="alternate"][hreflang="${otherLanguage}"]`)
          ).toHaveAttribute('href', canonicalOrigin + otherPrefix + '/destinations/tokyo')
        }
      }
    }
    expect(headings.size).toBe(3)
    expect(titles.size).toBe(3)
    await page.goto('/ka')
    await expect(page.locator('a[href="/ka/destinations/tokyo"]').first()).toBeVisible()
    const unknown = await page.goto('/fr/destinations/tokyo')
    expect(unknown.status()).toBe(404)
    const privateRoute = await page.goto('/es/trips/test')
    expect(privateRoute.status()).toBe(404)
  } finally {
    await page.close()
  }
})
