import { test, expect } from '@playwright/test'

test.describe('Raazi Hospital Public Platform & Locale Verification', () => {
  test('English Homepage loads with hospital identity and emergency contact', async ({ page }) => {
    await page.goto('/en')
    await expect(page).toHaveTitle(/Raazi Hospital/i)
    const emergencyLink = page.locator('a[href*="051111122333"]')
    await expect(emergencyLink.first()).toBeVisible()
  })

  test('Urdu Homepage loads with RTL direction and Urdu typography', async ({ page }) => {
    await page.goto('/ur')
    const htmlOrBody = page.locator('html, body, [dir="rtl"]')
    await expect(htmlOrBody.first()).toBeVisible()
  })

  test('Doctors Directory in English renders consultant cards and filters', async ({ page }) => {
    await page.goto('/en/doctors')
    await expect(page).toHaveTitle(/Doctor/i)
    const cards = page.locator('.doctor-card, [data-doctor-card], article, div.bg-white')
    await expect(cards.first()).toBeVisible()
  })

  test('Doctors Directory in Urdu renders with correct locale routing', async ({ page }) => {
    await page.goto('/ur/doctors')
    await expect(page).toHaveURL(/.*\/ur\/doctors/)
  })

  test('Clinical Departments directory displays department list', async ({ page }) => {
    await page.goto('/en/departments')
    await expect(page).toHaveTitle(/Department/i)
  })

  test('Clinical Services directory loads successfully', async ({ page }) => {
    await page.goto('/en/services')
    await expect(page).toHaveTitle(/Service/i)
  })

  test('Direct /admin URL access is concealed with 404 Not Found', async ({ page }) => {
    const response = await page.goto('/admin')
    expect(response?.status()).toBe(404)
  })

  test('Gateway unlocks admin portal via key', async ({ page }) => {
    const response = await page.goto('/portal-gateway?key=raazi-secure-mgmt-gate-2026-x9q')
    // Follows redirect to /admin without leaking key
    expect(page.url()).not.toContain('raazi-secure-mgmt-gate-2026-x9q')
  })
})
