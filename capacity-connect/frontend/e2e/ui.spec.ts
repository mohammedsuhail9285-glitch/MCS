import { expect, test } from '@playwright/test';

/** Browser smoke: public pages and the real backend Quick Demo Login. */
test('public pages and student navigation', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/demonstrated skills/i);
  await page.locator('a[href="/features"]').first().click();
  await expect(page).toHaveURL(/features/);

  await page.goto('/login');
  const demoStudent = page.getByRole('button', { name: /Demo Student/i });
  await expect(demoStudent).toBeVisible();
  await demoStudent.click();
  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByRole('heading', { name: /Hello/i })).toBeVisible();

  for (const [label, path] of [
    ['Skill Twin', /skill-twin/], ['Skill Gaps', /gaps/], ['Role Readiness', /role-readiness/],
    ['Recommendations', /recommendations/], ['What-If Simulator', /what-if/],
    ['Skill Freshness', /freshness/], ['Doubt Assistant', /doubt-assistant/],
    ['Public Portfolio', /portfolio/], ['Certificates', /certificates/],
    ['Badges & Streaks', /gamification/], ['Offline Study Packs', /offline-packs/],
  ] as [string, RegExp][]) {
    await page.getByRole('link', { name: new RegExp(label, 'i') }).first().click();
    await expect(page).toHaveURL(path);
    await expect(page.locator('main')).toBeVisible();
  }
});

test('trainer and admin workspaces load real data', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: /Demo Trainer/i }).click();
  await expect(page).toHaveURL(/\/app$/);
  await page.goto('/app/trainer');
  await expect(page.getByRole('heading', { name: /Trainer Workspace/i })).toBeVisible();
  await page.goto('/app/submissions');
  await expect(page.locator('main')).toBeVisible();
  await page.goto('/app/profile');
  await page.getByRole('button', { name: /Log out/i }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.evaluate(() => localStorage.clear());
  await page.goto('/login');
  await page.getByRole('button', { name: /Demo Admin/i }).click();
  await expect(page).toHaveURL(/\/app$/);
  await page.goto('/app/admin');
  await expect(page.getByRole('heading', { name: /Platform Analytics/i })).toBeVisible();
});
