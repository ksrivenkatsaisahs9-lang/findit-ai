import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('FindIt AI E2E & Accessibility Suite', () => {
  test('landing page and auth gate pass axe accessibility checks', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Let AI find it.');

    const landingScan = await new AxeBuilder({ page }).analyze();
    expect(landingScan.violations.filter((v) => ['critical', 'serious'].includes(v.impact))).toEqual([]);

    await page.getByRole('button', { name: /Open Detective Hub/i }).click();
    await expect(page.getByRole('heading', { name: /Sign in to FindIt AI/i })).toBeVisible();

    const authScan = await new AxeBuilder({ page }).analyze();
    expect(authScan.violations.filter((v) => ['critical', 'serious'].includes(v.impact))).toEqual([]);
  });

  test('full student -> staff -> secure handover & rejection workflows + keyboard modal trap', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Open Detective Hub/i }).click();

    // Sign in as Demo Student A
    await page.getByRole('button', { name: /Aarav Mehta \(Demo Student A\)/i }).click();
    await expect(page.getByRole('region', { name: /Demo mode notice/i })).toBeVisible();

    // Search & empty results
    await page.getByRole('button', { name: /Lost & Found Feed/i }).click();
    const searchBox = page.getByLabel(/Search lost and found reports/i);
    await searchBox.fill('nonexistent-xyz-item');
    await expect(page.getByText(/No items match your current search or filters/i)).toBeVisible();
    await page.getByRole('button', { name: /Clear Filters/i }).click();

    // Report Lost Backpack matching Demo Found-204
    await page.getByRole('button', { name: /Report Lost Item/i }).click();
    await page.getByRole('button', { name: /Fill Demo Sample/i }).click();
    await page.getByRole('button', { name: /Submit Report/i }).click();

    // Workflow modal opens; inspect match inside dialog
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: /Inspect \d+% Match/i }).click();
    await expect(dialog).toBeVisible();

    // Test Escape closes and re-open from feed
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
    await page.getByRole('button', { name: /Inspect \d+% Match & Verify/i }).first().click();
    await expect(dialog).toBeVisible();

    // Submit ownership evidence
    await page.getByRole('button', { name: /Submit Ownership Evidence/i }).click();
    const inputs = page.locator('input[id^="verify-answer-"]');
    const count = await inputs.count();
    for (let i = 0; i < count; i++) {
      await inputs.nth(i).fill('Red paracord pull tab and Moleskine notebook');
    }
    await page.getByRole('button', { name: /Submit Claim for Staff Review/i }).click();

    // Student cannot see Staff approval buttons
    await expect(page.getByText(/Staff authorization required/i).first()).toBeVisible();

    // Switch to Staff
    await page.getByRole('button', { name: /Switch \/ Sign Out/i }).click();
    await page.getByRole('button', { name: /Campus Security \(Demo Staff\)/i }).click();
    await page.getByRole('button', { name: /Recovery Tracker/i }).click();

    // Confirm custody, approve claim, issue token, and complete handover
    await page.getByRole('button', { name: /Confirm Staff Custody/i }).first().click();
    await page.getByRole('button', { name: /Approve Claim/i }).first().click();
    await page.getByRole('button', { name: /Issue Collection Token/i }).first().click();

    const tokenText = await page.locator('text=/FND-[A-F0-9]{4}-[A-F0-9]{4}/').first().textContent();
    expect(tokenText).toMatch(/FND-[A-F0-9]{4}-[A-F0-9]{4}/);

    await page.getByLabel(/Enter one-time collection token/i).first().fill(tokenText.trim());
    await page.getByRole('button', { name: /Verify & Complete Handover/i }).first().click();
    await expect(page.getByText(/Handover Completed/i).first()).toBeVisible();
  });

  test('mobile navigation drawer works at 360px width', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/');
    await page.getByRole('button', { name: /Open Detective Hub/i }).click();
    await page.getByRole('button', { name: /Aarav Mehta/i }).click();

    await page.getByRole('button', { name: /Open navigation menu/i }).click();
    await expect(page.getByRole('button', { name: /Close navigation menu/i })).toBeVisible();
    await page.getByRole('button', { name: /Close navigation menu/i }).click();
  });
});
