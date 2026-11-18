import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { createDemoFixture } from '../src/test/demo-fixture';

async function installApi(page: Page) {
  const fixture = createDemoFixture();
  const user = fixture.users.find((entry) => entry.role === 'admin')!;
  let authenticated = false;
  let offline = false;
  await page.route('**/api/v1/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (offline) {
      await route.fulfill({ status: 503, json: { message: 'Server sementara tidak tersedia.' } });
      return;
    }
    if (path.endsWith('/auth/login')) {
      const body = route.request().postDataJSON() as { identifier: string; password: string };
      if (body.identifier !== user.email || body.password !== 'admin123') {
        await route.fulfill({ status: 401, json: { message: 'ID/email atau password salah.' } });
        return;
      }
      authenticated = true;
      await route.fulfill({ json: { data: { user } } });
      return;
    }
    if (path.endsWith('/auth/logout')) {
      authenticated = false;
      await route.fulfill({ json: { data: { loggedOut: true } } });
      return;
    }
    if (!authenticated) {
      await route.fulfill({ status: 401, json: { message: 'Sesi tidak ditemukan.' } });
      return;
    }
    if (path.endsWith('/auth/me')) {
      await route.fulfill({ json: { data: { user } } });
    } else if (path.endsWith('/research-types')) {
      await route.fulfill({
        json: {
          data: [],
          meta: {
            total: 0,
            summary: { totalAllocated: '0', totalCommitted: '0', totalRemaining: '0' },
          },
        },
      });
    } else if (path.endsWith('/users')) {
      await route.fulfill({
        json: {
          data: [{ ...user, isActive: true, lastLoginAt: null, updatedAt: user.createdAt }],
          meta: { total: 1, summary: { totalAdmins: 1, totalPengaju: 0, totalInactive: 0 } },
        },
      });
    } else if (path.endsWith('/rabs')) {
      await route.fulfill({ json: { data: [] } });
    } else if (path.endsWith('/requests/summary')) {
      await route.fulfill({
        json: {
          data: {
            cancelledCount: 0,
            totalRab: '0',
            rabPurchases: '0',
            nonRabPurchases: '0',
            rabAvailable: false,
            missingInvoiceCount: 0,
            unclassifiedCount: 0,
            unclassifiedAmount: '0',
            generatedAt: new Date().toISOString(),
          },
        },
      });
    } else if (path.endsWith('/requests')) {
      await route.fulfill({
        json: { data: [], meta: { total: 0, participants: [user], notifications: [] } },
      });
    } else {
      throw new Error(`Unexpected test API path: ${path}`);
    }
  });
  return {
    expire: () => {
      authenticated = false;
    },
    setOffline: (value: boolean) => {
      offline = value;
    },
  };
}

async function login(page: Page) {
  await page.getByLabel('ID / NIM / EMAIL').fill('admin@gmail.com');
  await page.getByLabel('PASSWORD', { exact: true }).fill('admin123');
  await page.getByRole('button', { name: 'Masuk ke Dashboard' }).click();
}

test('API session survives refresh and logout clears protected data', async ({ page }) => {
  await installApi(page);
  await page.goto('/');
  await login(page);
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
  await expect(page.getByRole('article', { name: 'Total Request', exact: true })).toContainText(
    '0',
  );
  await expect(page.getByText('Mode demo · Data contoh')).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Keluar', exact: true }).click();
  await expect(page.getByLabel('ID / NIM / EMAIL')).toBeVisible();
  await page.goto('/dashboard');
  await expect(page.getByLabel('ID / NIM / EMAIL')).toBeVisible();
});

test('API outages cannot authenticate the public demo credentials', async ({ page }) => {
  const api = await installApi(page);
  await page.goto('/');
  await expect(page.getByLabel('ID / NIM / EMAIL')).toBeVisible();
  api.setOffline(true);
  await login(page);
  await expect(page.getByRole('alert')).toContainText('Server sementara tidak tersedia.');
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toHaveCount(0);
});

test('an expired server session rejects the cached account after refresh', async ({ page }) => {
  const api = await installApi(page);
  await page.goto('/');
  await login(page);
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
  api.expire();
  await page.reload();
  await expect(page.getByLabel('ID / NIM / EMAIL')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toHaveCount(0);
});

test('session check has an accessible retry action when the server recovers', async ({ page }) => {
  const api = await installApi(page);
  api.setOffline(true);
  await page.goto('/dashboard');
  await expect(page.getByRole('alert')).toContainText('Server sementara tidak tersedia.');
  api.setOffline(false);
  await page.getByRole('button', { name: 'Coba lagi' }).click();
  await expect(page.getByLabel('ID / NIM / EMAIL')).toBeVisible();
});
