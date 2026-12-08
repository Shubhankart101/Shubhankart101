import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

// Fails on serious/critical WCAG A/AA issues in the Legacy page (the text-first view recruiters and screen readers use).
test('legacy view has no serious or critical accessibility violations', async ({ page }) => {
  test.setTimeout(120_000)
  await page.route('**/api/**', (route) => route.fulfill({ status: 503, contentType: 'application/json', body: '{}' }))
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/?classic=1')
  await expect(page.getByRole('heading', { name: 'Shubhankar Thapliyal' })).toBeVisible()

  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa'])
    .exclude('canvas')
    .analyze()
  const blocking = results.violations.filter((v) => ['serious', 'critical'].includes(v.impact))
  expect(blocking.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes[0]?.target?.join(' ')}`)).toEqual([])
})

test('quick recruiter view is text-first, offers downloads and has no serious accessibility violations', async ({ page }) => {
  await page.goto('/?mode=quick')
  await expect(page.getByRole('heading', { level: 1, name: 'Shubhankar Thapliyal' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Email me' })).toHaveAttribute('href', /^mailto:/)
  await expect(page.getByRole('link', { name: 'Resume (1 page)' })).toHaveAttribute('href', /RESUME-1PAGE\.pdf$/)
  await expect(page.locator('canvas')).toHaveCount(0)

  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  expect(results.violations.filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => `${v.id}: ${v.nodes[0]?.target?.join(' ')} ${v.nodes[0]?.any?.[0]?.message}`)).toEqual([])
})

test('quick view tailors to ?role=, fits a phone without sideways scroll, and prints without buttons', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto('/?mode=quick&role=ai')
  await expect(page.getByText('Focus: GenAI / Agentic AI')).toBeVisible()
  await expect(page.locator('.quick-chips li').first()).toHaveText('Python')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)

  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.quick-cta')).toBeHidden()
})

test('3D desk HUD is keyboard operable and has no serious accessibility violations', async ({ page }) => {
  test.setTimeout(240_000)
  await page.route('**/api/**', (route) => route.fulfill({ status: 503, contentType: 'application/json', body: '{}' }))
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/?classic=1')
  await page.getByRole('button', { name: /switch to new 3d desk view/i }).click()
  await page.waitForSelector('main.desk-3d.is-exploring canvas')
  await expect(page.locator('.hud-crumbs')).toBeVisible()
  await expect(page.getByText(/interactive 3d developer desk/i).first()).toBeAttached()

  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).exclude('canvas').analyze()
  expect(results.violations.filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => `${v.id}: ${v.nodes[0]?.target?.join(' ')} ${v.nodes[0]?.any?.[0]?.message}`)).toEqual([])

  // The shortcuts dialog opens from the keyboard, takes focus, closes on Escape and hands focus back.
  await page.getByRole('button', { name: /menu/i }).click()
  const opener = page.getByRole('button', { name: /shortcuts/i })
  await opener.focus()
  await page.keyboard.press('?')
  const dialog = page.getByRole('dialog', { name: /keyboard shortcuts/i })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Close' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(dialog.getByRole('button', { name: 'Close' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(opener).toBeFocused()
})
