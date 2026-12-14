import { expect, test } from '@playwright/test'

test.describe('portfolio browser smoke tests', () => {
  // The Django API is not part of the e2e server; fail fast so the static fallbacks load deterministically.
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/**', (route) => route.fulfill({ status: 503, contentType: 'application/json', body: '{}' }))
  })

  test('legacy view renders cleanly without untransformed floating overlays or page errors', async ({ page }) => {
    test.setTimeout(240_000)
    const errors = []
    page.on('pageerror', (err) => errors.push(err.message))

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/?classic=1')

    await expect(page.getByRole('heading', { name: 'Shubhankar Thapliyal' })).toBeVisible()
    await page.getByRole('button', { name: /show all repositories/i }).click()
    await expect(page.getByText(/showing \d+( of \d+)? featured repositories/i)).toBeVisible({ timeout: 20_000 })

    // Interactive 3D Desk Simulation & Atmosphere Studio switches time/weather/audio cleanly in Legacy view.
    await expect(page.getByRole('heading', { name: /3D Desk Simulation & Atmosphere Studio/i })).toBeVisible()
    const monsoonPreset = page.getByRole('button', { name: /Monsoon Night Shift/i })
    await monsoonPreset.click()
    await expect(monsoonPreset).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.site-shell')).toHaveAttribute('data-time-period', 'night')
    await expect(page.locator('.site-shell')).toHaveAttribute('data-weather', 'storm')
    await page.getByRole('group', { name: 'Legacy time of day' }).getByRole('button', { name: 'Morning' }).click()
    await page.getByRole('group', { name: 'Legacy weather' }).getByRole('button', { name: 'Snow' }).click()
    await expect(page.locator('.site-shell')).toHaveAttribute('data-time-period', 'morning')
    await expect(page.locator('.site-shell')).toHaveAttribute('data-weather', 'snow')
    // Keyboard shortcut cycles the shared time of day (Morning -> Day).
    await page.keyboard.press('t')
    await expect(page.locator('.site-shell')).toHaveAttribute('data-time-period', 'day')
    await page.getByRole('group', { name: 'Legacy office audio' }).getByRole('button', { name: '80s Office Loop' }).click()
    await expect(page.getByRole('button', { name: 'Toggle legacy office audio' })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.legacy-atmosphere-canvas')).toBeVisible()

    // No oversized untransformed 640px System 7 overlay or Rolodex overlay may float visible at (0,0) in top-left of sidebar.
    await page.waitForSelector('aside.desk-3d canvas')
    await page.waitForTimeout(800)
    const untransformedVisible = await page.evaluate(() => {
      return [...document.querySelectorAll('.s7, .rolo')].some((node) => {
        const rect = node.getBoundingClientRect()
        const visible = getComputedStyle(node).visibility !== 'hidden'
        return visible && rect.width > 340
      })
    })
    expect(untransformedVisible).toBe(false)

    // Interactive Architecture Map mirrors README.md pillars & wraps cleanly without horizontal overflow.
    const archHeading = page.getByRole('heading', { name: /interactive architecture map/i })
    await archHeading.scrollIntoViewIfNeeded()
    await expect(archHeading).toBeVisible()
    await page.getByRole('button', { name: /cloud, devops & msfde labs/i }).click()

    // Ensure every Architecture Map card and text wraps strictly inside its .arch-detail mac-window container.
    const archOverflow = await page.evaluate(() => {
      const box = document.querySelector('.arch-detail')
      if (!box) return false
      const boxRect = box.getBoundingClientRect()
      if (box.scrollWidth > box.clientWidth + 2) return true
      return [...box.querySelectorAll('.arch-repo-node, .arch-repo-top strong, .arch-chip')].some((el) => {
        const r = el.getBoundingClientRect()
        return r.right > boxRect.right + 1 || el.scrollWidth > el.clientWidth + 2
      })
    })
    expect(archOverflow).toBe(false)

    await page.getByRole('button', { name: /rag & mcp systems/i }).click()

    // Interactive CV modal switches lenses cleanly in Legacy view and mirrors canonical resume sections.
    await expect(page.getByText(/GSM and Communication - Airtel/i).first()).toBeVisible()
    await expect(page.getByText(/Reading Technical Books, Horology, Motorcycle Restoration/i).first()).toBeVisible()
    await page.getByRole('button', { name: /interactive cv/i }).click()
    const cvDialog = page.getByRole('dialog')
    await expect(cvDialog).toBeVisible()
    await cvDialog.getByRole('button', { name: /microsoft fde/i }).click()
    await expect(cvDialog.getByRole('status')).toContainText(/Wipro First Cohort/i)
    await cvDialog.getByRole('button', { name: /full profile/i }).click()
    await cvDialog.getByRole('tab', { name: /case studies \(7\)/i }).click()
    await expect(cvDialog.getByText(/Ansible Playbook Generator \| US Bank/i)).toBeVisible()
    await cvDialog.getByRole('tab', { name: /credentials \(18\)/i }).click()
    await expect(cvDialog.getByText(/GitHub Copilot \(GH-300\)/i)).toBeVisible()
    await cvDialog.getByRole('tab', { name: 'ATS Preview' }).click()
    await expect(cvDialog.getByLabel('ATS plain text preview')).toContainText('PROFESSIONAL EXPERIENCE')
    await cvDialog.getByRole('button', { name: 'Close resume preview' }).click()

    await page.getByLabel('Visitor name').fill('E2E Verifier')
    await page.getByLabel('Guestbook note').fill('Verified Architecture Map and retro Guestbook in Playwright!')
    await page.getByRole('button', { name: /sign guestbook/i }).click()
    await expect(page.getByText('Verified Architecture Map and retro Guestbook in Playwright!')).toBeVisible()
    await expect(page.getByLabel('Live platform deployment status')).toContainText('ONLINE')

    // Clicking live status opens Meta-Ops Telemetry modal cleanly.
    await page.getByLabel('Live platform deployment status').click()
    await expect(page.getByRole('heading', { name: /how this portfolio runs in production/i })).toBeVisible()
    await page.getByRole('button', { name: /close telemetry panel/i }).click()

    // Role spotlight deep link filters & highlights cleanly.
    await page.goto('/?classic=1&role=fde')
    await expect(page.getByText(/Tailored Spotlight: Forward Deployment Engineering/i)).toBeVisible()

    expect(errors).toEqual([])
  })

  test('new 3D view boots cleanly, switches to legacy view, and fits mobile viewport without overflow', async ({ page }) => {
    test.setTimeout(240_000)
    const errors = []
    page.on('pageerror', (err) => errors.push(err.message))

    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')

    await expect(page.getByRole('button', { name: /power on/i })).toBeVisible()
    // Power on -> Skip -> Turn off computer -> Power back on returns to Kalinka boot screen.
    await page.getByRole('button', { name: /power on/i }).click()
    await expect(page.getByRole('status', { name: 'Starting up' })).toContainText('KALINKA.WAV')
    await page.getByRole('button', { name: /skip/i }).click()
    await page.getByRole('button', { name: /turn off computer/i }).click()
    await page.getByRole('button', { name: /safe to turn off your computer/i }).click()
    // The boot song rotates through the playlist, so a second boot plays a different track.
    await expect(page.getByRole('status', { name: 'Starting up' })).toContainText(/[A-Z]+\.WAV/)
    await expect(page.getByRole('status', { name: 'Starting up' })).not.toContainText('ANTHEM.WAV')
        await page.getByRole('button', { name: /skip/i }).click()
        await page.getByRole('link', { name: /open legacy view/i }).click()

    await expect(page.getByRole('heading', { name: 'Shubhankar Thapliyal' })).toBeVisible()
    const overflows = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
    expect(overflows).toBe(false)

    // Switching back to New view restores the interactive 3D desk cleanly.
    await page.getByRole('button', { name: /switch to new 3d desk view/i }).click()
    await page.waitForSelector('main.desk-3d.is-exploring canvas')

    // Desk index starts collapsed on page load and only opens when clicking '+'.
    const deskIndexHead = page.locator('.hud-index-head')
    await expect(deskIndexHead).toHaveAttribute('aria-expanded', 'false')
    await expect(page.locator('.hud-index ul')).toHaveCount(0)
    await deskIndexHead.click()
    await expect(deskIndexHead).toHaveAttribute('aria-expanded', 'true')
    await expect(page.locator('.hud-index ul')).toBeVisible()
    await expect(page.locator('.hud-index')).toContainText('Calendar & IST')
    await expect(page.locator('.hud-index')).toContainText('Wall Watch & IST')
    await expect(page.locator('.hud-index')).toContainText('Black IP phone (right)')
    await page.getByRole('button', { name: /wall watch & ist/i }).click()
    await expect(page.locator('.hud-caption')).toContainText('Station dial watch')
    await expect(page.getByRole('button', { name: /^Back/ })).toBeEnabled()
    await page.getByRole('button', { name: /^Back/ }).click()
    await expect(page.getByRole('button', { name: /^Back/ })).toBeDisabled()
    if (await deskIndexHead.getAttribute('aria-expanded') === 'true') {
      await deskIndexHead.click()
    }
    await expect(deskIndexHead).toHaveAttribute('aria-expanded', 'false')

    // All secondary controls live in the Menu dropdown; Ring Phone animates its HUD icon and phone LCD.
    await expect(page.getByRole('button', { name: /lamp on/i })).toBeHidden()
    await page.getByRole('button', { name: /menu/i }).click()
    const ringBtn = page.getByRole('button', { name: 'Ring the desk phone' })
    await ringBtn.click()
    await expect(ringBtn).toHaveClass(/is-ringing/)
    await expect(ringBtn).not.toHaveClass(/is-ringing/, { timeout: 15000 })

    await expect(page.getByRole('button', { name: /lamp on/i })).toBeVisible()
    await expect(page.getByRole('button', { name: /desk secrets progress/i })).toContainText('★ 0/5')
    await page.getByRole('button', { name: /lamp on/i }).click()
    await expect(page.getByRole('button', { name: /desk secrets progress/i })).toContainText('★ 1/5')

    // Interactive Time-of-Day & Weather HUD controls update live without mobile overflow.
    const nightBtn = page.getByRole('group', { name: 'Time of day' }).getByRole('button', { name: 'Night' })
    const stormBtn = page.getByRole('group', { name: 'Weather' }).getByRole('button', { name: 'Storm' })
    await nightBtn.click()
    await expect(nightBtn).toHaveAttribute('aria-pressed', 'true')
    await stormBtn.click()
    await expect(stormBtn).toHaveAttribute('aria-pressed', 'true')
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true)

    // Time and weather selections survive switching between the two views.
    await page.getByRole('button', { name: /menu/i }).click()
    await page.getByRole('button', { name: 'Switch to legacy view' }).click()
    await expect(page.locator('.site-shell')).toHaveAttribute('data-time-period', 'night')
    await expect(page.locator('.site-shell')).toHaveAttribute('data-weather', 'storm')
    const legacyAudioToggle = page.getByRole('button', { name: 'Toggle legacy office audio' })
    if (await legacyAudioToggle.getAttribute('aria-pressed') === 'true') await legacyAudioToggle.click()
    await page.getByRole('button', { name: /switch to new 3d desk view/i }).click()
    await page.waitForSelector('main.desk-3d.is-exploring canvas')
    await expect(page.getByRole('group', { name: 'Time of day' }).getByRole('button', { name: 'Night' })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('group', { name: 'Weather' }).getByRole('button', { name: 'Storm' })).toHaveAttribute('aria-pressed', 'true')
    const hudMenu = page.locator('.hud-more-toggle')
    await hudMenu.click()
    const deskAudioToggle = page.getByRole('button', { name: '80s Office off' })
    await expect(deskAudioToggle).toHaveAttribute('aria-pressed', 'false')
    await deskAudioToggle.click()

    // 80s Office background audio loop, Web Audio engine unlock, and Mainframe simulator work cleanly.
    await expect(page.getByRole('button', { name: /80s office on/i })).toBeVisible()
    await page.getByRole('button', { name: 'Open 80s office audio mixer' }).click()
    const audWin = page.getByRole('region', { name: 'Office Audio Mixer' })
    await expect(audWin).toBeVisible()
    await expect(audWin.getByText(/Office Audio Engine:\s*RUNNING/i)).toBeVisible()
    const audioStatuses = await page.evaluate(async () => {
      const tracks = [
        '/audio/office-ambience.mp3',
        '/audio/office-mainframe.mp3',
        '/audio/office-floor.mp3',
        '/audio/office-printer.mp3',
        '/audio/office-typing.mp3',
        '/audio/office-phone.mp3',
        '/audio/rain-ambience.mp3',
      ]
      const res = await Promise.all(tracks.map((src) => fetch(src, { method: 'HEAD' })))
      return res.map((r) => r.status)
    })
    expect(audioStatuses).toEqual([200, 200, 200, 200, 200, 200, 200])
    await page.waitForTimeout(900)
    await audWin.getByRole('button', { name: 'Test Keyboard Clatter' }).dispatchEvent('click')
    await audWin.getByRole('button', { name: 'Test Printer Zip' }).dispatchEvent('click')
    if (await hudMenu.getAttribute('aria-expanded') !== 'true') await hudMenu.click()
    await page.getByRole('button', { name: 'Mainframe Drill' }).click()
    await expect(page.getByRole('button', { name: /active outage/i })).toBeVisible()

    // Soviet idle screensaver covers the full viewport with zero overflow and dismisses cleanly.
    await page.keyboard.press('i')
    const saver = page.getByRole('button', { name: /soviet crt starfield screensaver/i })
    await expect(saver).toBeVisible()
    const saverMetrics = await page.evaluate(() => {
      const btn = document.querySelector('.soviet-saver.is-global')
      const cvs = btn?.querySelector('canvas')
      const r = btn?.getBoundingClientRect()
      const cr = cvs?.getBoundingClientRect()
      return {
        btnW: Math.round(r?.width || 0),
        btnH: Math.round(r?.height || 0),
        cvsW: Math.round(cr?.width || 0),
        cvsH: Math.round(cr?.height || 0),
        vpW: window.innerWidth,
        vpH: window.innerHeight,
        overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
        overflowY: document.documentElement.scrollHeight > window.innerHeight + 1,
      }
    })
    expect(saverMetrics.btnW).toBe(saverMetrics.vpW)
    expect(saverMetrics.btnH).toBe(saverMetrics.vpH)
    expect(saverMetrics.cvsW).toBe(saverMetrics.vpW)
    expect(saverMetrics.cvsH).toBe(saverMetrics.vpH)
    expect(saverMetrics.overflowX).toBe(false)
    expect(saverMetrics.overflowY).toBe(false)
    await saver.click()
    await expect(saver).not.toBeVisible()

    // 3D keyboard shortcuts and the copy-link control share the same environment state.
    if (await hudMenu.getAttribute('aria-expanded') !== 'true') await hudMenu.click()
    await expect(page.getByRole('button', { name: 'Copy link to this scene' })).toBeVisible()
    await page.keyboard.press('w')
    await expect(page.locator('.hud-env').getByRole('group', { name: 'Weather', exact: true }).getByRole('button', { name: 'Snow' })).toHaveAttribute('aria-pressed', 'true')
    expect(errors).toEqual([])
  })

  test('System 7 overlay stays hidden in the desk overview and appears only when the Mac is focused', async ({ page }) => {
    test.setTimeout(240_000)
    const errors = []
    page.on('pageerror', (err) => errors.push(err.message))
    await page.setViewportSize({ width: 1666, height: 766 })
    // Software WebGL is slow here; keep the idle screensaver from covering the desk mid-test.
    await page.addInitScript(() => window.localStorage.setItem('desk-screensaver-delay', '0'))
    await page.goto('/?classic=1')
    await page.waitForSelector('aside.desk-3d canvas')
    await page.waitForTimeout(1500)

    const screenVisible = () => page.evaluate(() => {
      const node = document.querySelector('.s7')
      return Boolean(node) && getComputedStyle(node.parentElement).visibility !== 'hidden'
    })
    expect(await screenVisible()).toBe(false)

    await page.getByRole('button', { name: /switch to new 3d desk view/i }).click()
    await page.waitForSelector('main.desk-3d.is-exploring canvas')
    await page.waitForTimeout(1500)
    expect(await screenVisible()).toBe(false)

    await page.keyboard.press('1')
    await expect(page.locator('.hud-crumbs')).toContainText('My Macintosh')
    await expect.poll(screenVisible, { timeout: 10_000 }).toBe(true)

    // The Screen Saver control panel opens from the Mac's desktop and remembers the chosen saver.
    await page.locator('.s7').getByRole('button', { name: 'Screen Saver', exact: true }).dblclick()
    const panel = page.getByRole('region', { name: 'Screen Saver' })
    await expect(panel).toBeVisible()
    await panel.getByRole('radio', { name: 'Sputnik-1' }).check()
    await expect(panel.getByRole('button', { name: /sputnik-1 screensaver/i })).toBeVisible()
    expect(await page.evaluate(() => window.localStorage.getItem('desk-screensaver'))).toBe('sputnik')
    if (process.env.SAVER_SHOT) await page.locator('.s7').screenshot({ path: process.env.SAVER_SHOT })
    expect(errors).toEqual([])
  })

  test('Moscow office swaps the city, the Soviet PC and the radio, and survives a reload', async ({ page }) => {
    test.setTimeout(240_000)
    const errors = []
    page.on('pageerror', (err) => errors.push(err.message))
    await page.setViewportSize({ width: 1366, height: 768 })
    await page.addInitScript(() => window.localStorage.setItem('desk-screensaver-delay', '0'))
    await page.goto('/?classic=1')
    await page.getByRole('button', { name: /switch to new 3d desk view/i }).click()
    await page.waitForSelector('main.desk-3d.is-exploring canvas')
    await page.waitForTimeout(1500)
    if (process.env.CITY_SHOT) await page.screenshot({ path: `${process.env.CITY_SHOT}-nyc.png` })

    const city = page.getByRole('group', { name: 'City' })
    await expect(city.getByRole('button', { name: 'New York' })).toHaveAttribute('aria-pressed', 'true')
    await city.getByRole('button', { name: 'Moscow' }).click()
    await expect(city.getByRole('button', { name: 'Moscow' })).toHaveAttribute('aria-pressed', 'true')
    await page.locator('.hud-more-toggle').click()
    await expect(page.getByRole('button', { name: /ministry office (on|off)/i })).toBeVisible()
    expect(await page.evaluate(() => window.localStorage.getItem('desk-city'))).toBe('moscow')
    await page.locator('.hud-more-toggle').click()
    await page.waitForTimeout(1500)
    if (process.env.CITY_SHOT) await page.screenshot({ path: `${process.env.CITY_SHOT}-moscow.png` })

    await page.keyboard.press('1')
    await expect(page.locator('.hud-crumbs')).toContainText('Электроника')
    await page.getByRole('button', { name: /^Back/ }).click()

    // No Spotify in the Soviet office: the radio only offers a volume control for the uploaded songs.
    await page.keyboard.press('6')
    await expect(page.locator('.hud-caption')).toContainText('western music is banned')
    const volume = page.getByRole('slider', { name: 'Radio volume' })
    await expect(volume).toBeVisible()
    await volume.fill('0.3')
    expect(await page.evaluate(() => window.localStorage.getItem('desk-radio-volume'))).toBe('0.3')
    await expect(page.getByRole('button', { name: /spotify/i })).toHaveCount(0)
    await page.waitForTimeout(1200)
    if (process.env.CITY_SHOT) await page.screenshot({ path: `${process.env.CITY_SHOT}-radio.png` })

    await page.goto('/?classic=1')
    await page.getByRole('button', { name: /switch to new 3d desk view/i }).click()
    await expect(page.getByRole('group', { name: 'City' }).getByRole('button', { name: 'Moscow' })).toHaveAttribute('aria-pressed', 'true')
    expect(errors).toEqual([])
  })
})
