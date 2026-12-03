import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const portals = [
  { role: 'student', heading: 'Welcome, researcher.', field: 'Full name' },
  { role: 'admin', heading: 'Welcome back, Admin.', field: 'Email address' },
  { role: 'superadmin', heading: 'A shared vision starts here.', field: 'Secret key' },
];

function localEnv() {
  const values = Object.fromEntries(readFileSync(resolve('backend/.env'), 'utf8').split(/\r?\n/)
    .filter((line) => line && !line.trimStart().startsWith('#') && line.includes('='))
    .map((line) => {
      const index = line.indexOf('=');
      return [line.slice(0, index), line.slice(index + 1)];
    }));
  return values as Record<string, string>;
}

async function signInStudent(page: import('@playwright/test').Page) {
  const env = localEnv();
  expect(env.LOCAL_STUDENT_FULL_NAME, 'Run npm run auth:seed before e2e tests').toBeTruthy();
  await page.goto('/student/login');
  await page.getByLabel('Full name', { exact: true }).fill(env.LOCAL_STUDENT_FULL_NAME);
  await page.getByLabel('LRN number', { exact: true }).fill(env.LOCAL_STUDENT_LRN);
  await page.getByRole('button', { name: /Sign in to your library/ }).click();
}

async function signInAdmin(page: import('@playwright/test').Page) {
  const env = localEnv();
  expect(env.LOCAL_ADMIN_EMAIL, 'Run npm run auth:seed before e2e tests').toBeTruthy();
  await page.goto('/admin/login');
  await page.getByLabel('Email address', { exact: true }).fill(env.LOCAL_ADMIN_EMAIL);
  await page.getByLabel('Password', { exact: true }).fill(env.LOCAL_ADMIN_PASSWORD);
  await page.getByRole('button', { name: /Continue to verification/ }).click();
  await page.getByLabel('Full name', { exact: true }).fill('Local Development Admin');
  await page.getByRole('button', { name: /Verify and sign in/ }).click();
}

async function signInSuperAdmin(page: import('@playwright/test').Page) {
  const env = localEnv();
  expect(env.SUPER_ADMIN_SECRET_KEY, 'Run npm run auth:setup before e2e tests').toBeTruthy();
  await page.goto('/superadmin/login');
  await page.getByLabel('Secret key', { exact: true }).fill(env.SUPER_ADMIN_SECRET_KEY);
  await page.getByLabel('Secret password', { exact: true }).fill(env.SUPER_ADMIN_SECRET_PASSWORD);
  await page.getByRole('button', { name: /Continue to verification/ }).click();
  await page.getByLabel('Verification code', { exact: true }).fill(env.SUPER_ADMIN_6_DIGIT_CODE);
  await page.getByRole('button', { name: /Verify and sign in/ }).click();
}

test('each role has an accessible login and no horizontal overflow', async ({ page }, testInfo) => {
  for (const portal of portals) {
    await page.goto(`/${portal.role}/login`);
    await expect(page.getByRole('heading', { name: portal.heading })).toBeVisible();
    await expect(page.getByLabel(portal.field, { exact: true })).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeEnabled();
    await expect(page.getByText('API connected', { exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    if (portal.role === 'student') {
      const assets = await page.evaluate(async () => {
        const load = async (src: string) => {
          const image = new Image();
          image.src = src;
          await image.decode();
          return image.naturalWidth > 0;
        };
        return {
          background: await load('/campus-background.jpg'),
          logo: await load('/school-logo.png'),
        };
      });
      expect(assets.background).toBe(true);
      expect(assets.logo).toBe(true);
      await expect(page.getByRole('banner').getByText('DigiLibR', { exact: true })).toBeVisible();
      await expect(page.getByRole('banner').getByText('Digital Library for Research', { exact: true })).toBeVisible();
      await expect(page.getByRole('banner').getByText('Calinan National Highschool', { exact: true })).toBeVisible();
      const viewport = page.viewportSize();
      if (viewport && viewport.width >= 1280) {
        await expect(page.getByRole('heading', { name: 'DigiLibR' })).toBeVisible();
        await expect(page.getByText('Research is seeing what everybody else has seen', { exact: false })).toBeVisible();
        await expect(page.getByText('12-STEM 1 · S.Y. 2026–2027', { exact: true })).toBeVisible();
        await expect(page.getByText('Abayon · Lopez · Manaois · Patalinghug', { exact: false })).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight)).toBe(true);
      }
      if (viewport && viewport.width >= 768) {
        await expect(page.getByRole('heading', { name: 'DigiLibR' })).toBeVisible();
      }
      await expect(page.getByRole('navigation', { name: 'Choose sign-in portal' })).toHaveCount(0);
      await page.screenshot({ path: testInfo.outputPath('student-login.png'), fullPage: true, animations: 'disabled' });
    }
  }
});

test('protected dashboards redirect to the corresponding login', async ({ page }) => {
  for (const { role } of portals) {
    await page.goto(`/${role}/dashboard`);
    await expect(page).toHaveURL(new RegExp(`/${role}/login$`));
  }
});

test('help dialog supports keyboard dismissal and restores focus', async ({ page }) => {
  await page.goto('/student/login');
  const trigger = page.getByRole('button', { name: /Contact your school/ });
  await trigger.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(trigger).toBeFocused();
});

test('role layouts adapt to desktop, tablet, and phone navigation', async ({ page }, testInfo) => {
  for (const { role } of portals) {
    await page.goto(`/preview/${role}/dashboard`);
    await expect(page.getByText('Development preview · No authenticated session or repository data')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Insights will grow with your activity' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    if (testInfo.project.name !== 'desktop') {
      await page.getByRole('button', { name: 'Open navigation menu' }).click();
      const drawer = page.getByRole('dialog');
      await expect(drawer).toBeVisible();
      await drawer.getByRole('link', { name: 'Profile', exact: true }).click();
      await expect(drawer).not.toBeVisible();
      await expect(page.getByRole('heading', { name: 'Profile', exact: true })).toBeVisible();
    }
    if (role === 'student') await page.screenshot({ path: testInfo.outputPath('student-workspace.png'), fullPage: true, animations: 'disabled' });
  }
});

test('unknown pages show a recovery link', async ({ page }) => {
  await page.goto('/unknown-page');
  await expect(page.getByRole('heading', { name: 'This page is off the shelf.' })).toBeVisible();
  await page.getByRole('link', { name: 'Return to sign in' }).click();
  await expect(page).toHaveURL(/\/student\/login$/);
});

test('authenticated shell redirects, profile menu, and logout work', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'covered once; responsive shell is covered separately');
  await page.goto('/');
  await expect(page).toHaveURL(/\/student\/login$/);
  await signInStudent(page);
  await expect(page).toHaveURL(/\/student\/dashboard$/);
  await expect(page.getByRole('heading', { name: 'Your research activity' })).toBeVisible();

  await page.getByRole('link', { name: 'Select Research' }).click();
  await expect(page.getByRole('heading', { name: 'Choose a research approach' })).toBeVisible();
  await page.getByRole('link', { name: /Qualitative Research/ }).click();
  await expect(page.getByRole('heading', { name: 'Qualitative Research' })).toBeVisible();
  const searchResponse = page.waitForResponse((response) => response.url().includes('/api/student/research/qualitative') && response.url().includes('q=nonexistent+browser+search'));
  await page.getByLabel('Search', { exact: true }).fill('nonexistent browser search');
  await searchResponse;
  await expect(page.getByText('No research documents found')).toBeVisible();
  await page.getByRole('link', { name: 'Search History' }).click();
  await expect(page.getByRole('heading', { name: 'Your research trail' })).toBeVisible();
  await page.getByLabel('Search', { exact: true }).fill('nonexistent browser search');
  await expect(page.getByRole('heading', { name: 'nonexistent browser search' }).first()).toBeVisible();

  await page.goto('/admin/dashboard');
  await expect(page).toHaveURL(/\/student\/dashboard$/);

  await page.getByRole('button', { name: 'Open account menu' }).click();
  await expect(page.getByRole('menu')).toBeVisible();
  await page.getByRole('menuitem', { name: 'Profile' }).click();
  await expect(page).toHaveURL(/\/student\/profile$/);
  await expect(page.getByRole('heading', { name: 'Profile' })).toBeVisible();
  await expect(page.getByRole('heading', { name: localEnv().LOCAL_STUDENT_FULL_NAME })).toBeVisible();
  await expect(page.getByText('Session status', { exact: true })).toBeVisible();
  await expect(page.getByText('Active', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Open account menu' }).click();
  await page.getByRole('menuitem', { name: /Logout/ }).click();
  await expect(page).toHaveURL(/\/student\/login$/);
  await page.goto('/student/dashboard');
  await expect(page).toHaveURL(/\/student\/login$/);
});

test('admin research management screens are reachable', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'covered once; responsive shell is covered separately');
  await signInAdmin(page);
  await expect(page).toHaveURL(/\/admin\/dashboard$/);
  await expect(page.getByRole('heading', { name: 'Your repository impact' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.goto('/admin/research');
  await expect(page.getByRole('heading', { name: 'Research Library' })).toBeVisible();
  await page.goto('/admin/research/upload');
  await expect(page.getByRole('heading', { name: 'Add research to the repository' })).toBeVisible();
  await expect(page.getByLabel('PDF File (up to 100 MB)')).toBeVisible();
  await page.getByLabel('Member 1', { exact: true }).fill('First Member');
  await page.getByRole('button', { name: 'Add member' }).click();
  await page.getByLabel('Member 2', { exact: true }).fill('Second Member');
  await page.getByRole('button', { name: 'Remove member 2' }).click();
  await expect(page.getByLabel('Member 2', { exact: true })).toHaveCount(0);
  await expect(page.getByLabel('Member 1', { exact: true })).toHaveValue('First Member');
  await expect(page.getByLabel('Section', { exact: true })).toHaveCount(0);
  await expect(page.getByLabel('Abstract', { exact: true })).toHaveCount(0);
  await expect(page.getByLabel('Keywords', { exact: true })).toHaveCount(0);
  await page.goto('/admin/research/archived');
  await expect(page.getByRole('heading', { name: 'Archived Research', exact: true })).toBeVisible();
  await page.goto('/admin/students');
  await expect(page.getByRole('heading', { name: 'Students' })).toBeVisible();
  await page.goto('/admin/students/create');
  await expect(page.getByRole('heading', { name: 'Create Student' })).toBeVisible();
  await expect(page.getByLabel('Grade/Year', { exact: true })).toHaveCount(0);
  await expect(page.getByLabel('Section', { exact: true })).toHaveCount(0);
  await expect(page.getByLabel('Academic Year', { exact: true })).toHaveCount(0);
  await page.goto('/admin/student-logs');
  await expect(page.getByRole('heading', { name: 'Student activity logs' })).toBeVisible();
});

test('super admin management screens are reachable', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'covered once; responsive shell is covered separately');
  await signInSuperAdmin(page);
  await expect(page).toHaveURL(/\/superadmin\/dashboard$/);
  await expect(page.getByRole('heading', { name: 'Institution-wide repository analytics' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.goto('/superadmin/admins');
  await expect(page.getByRole('heading', { name: 'Admin Management' })).toBeVisible();
  await page.goto('/superadmin/admins/create');
  await expect(page.getByRole('heading', { name: 'Create Admin' })).toBeVisible();
  await page.goto('/superadmin/students');
  await expect(page.getByRole('heading', { name: 'Students' })).toBeVisible();
  await page.goto('/superadmin/students/create');
  await expect(page.getByRole('heading', { name: 'Create Student' })).toBeVisible();
  await expect(page.getByLabel('Grade/Year', { exact: true })).toHaveCount(0);
  await expect(page.getByLabel('Section', { exact: true })).toHaveCount(0);
  await expect(page.getByLabel('Academic Year', { exact: true })).toHaveCount(0);
  await page.goto('/superadmin/research');
  await expect(page.getByRole('heading', { name: 'Research Overview' })).toBeVisible();
  await page.goto('/superadmin/admin-logs');
  await expect(page.getByRole('heading', { name: 'Admin Activity Logs' })).toBeVisible();
  await page.goto('/superadmin/announcements');
  await expect(page.getByRole('heading', { name: 'Announcements', exact: true })).toBeVisible();
  await page.getByLabel('Audience').selectOption('SPECIFIC_ADMIN');
  const recipientSelect = page.getByLabel('Admin Recipient');
  await expect(recipientSelect).toBeEnabled();
  await expect(recipientSelect.locator('option', { hasText: localEnv().LOCAL_ADMIN_EMAIL })).toHaveCount(1);
});
