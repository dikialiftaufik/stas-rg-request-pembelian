import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import type { DemoSnapshot } from '../src/features/demo/model';

async function login(page: Page, role = 'pengaju') {
  await page.setViewportSize({ width: 1900, height: 905 });
  await page.goto('/');
  await page.getByLabel('ID / NIM / EMAIL').fill(`${role}@gmail.com`);
  await page.getByLabel('PASSWORD', { exact: true }).fill(`${role}123`);
  await page.getByRole('button', { name: 'Masuk ke Dashboard' }).click();
  await page.waitForURL('**/dashboard');
  if (role === 'admin') await page.getByRole('button', { name: 'Nanti saja' }).click();
}
async function screenshots(page: Page, state: string) {
  for (const width of [1900, 1366, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 905 });
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText('Memuat analitik pengajuan…', { exact: true })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.screenshot({
      path: test.info().outputPath(`${state}-${width}.png`),
      fullPage: true,
    });
  }
}
test('requester discovers an older offer on the dashboard, compares and accepts it', async ({
  page,
}) => {
  test.setTimeout(60000);
  await login(page);
  const queue = page.getByRole('region', { name: 'Perlu tanggapan Anda', exact: true });
  await expect(queue).toContainText('Rak Perangkat');
  await expect(page.getByRole('region', { name: 'Pembelian Barang Terbaru' })).not.toContainText(
    'Rak Perangkat',
  );
  await screenshots(page, 'review-dashboard');
  await queue.getByRole('link', { name: 'Tinjau penawaran Rak Perangkat', exact: true }).click();
  await expect(page).toHaveURL(/\/requests\/request-23\/replacement/);
  await expect(
    page.getByText('Pembelian dijeda sampai Anda menanggapi penawaran ini.', { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('region', { name: 'Penawaran sebelumnya', exact: true }),
  ).toContainText('Rp 4.500.000');
  await expect(
    page.getByRole('region', { name: 'Penawaran pengganti', exact: true }).first(),
  ).toContainText('Rp 4.900.000');
  await expect(page.getByText(/Selisih total:/)).toContainText('400.000');
  await screenshots(page, 'review-comparison');
  const audit = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  expect(
    audit.violations.filter((row) => ['serious', 'critical'].includes(row.impact ?? '')),
  ).toEqual([]);
  await page.addStyleTag({ content: 'html { font-size: 200%; }' });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Setujui penawaran', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/requests\/request-23\?/);
  await expect(page.getByRole('main')).toContainText('Rp 4.900.000');
  await page.goto('/dashboard');
  await expect(queue).toHaveCount(0);
  await page.goto('/notifications');
  await expect(
    page.getByRole('link', { name: 'Lihat hasil penawaran', exact: true }),
  ).toBeVisible();
});

test('notification reading leaves the task active; rejection removes it and preserves history', async ({
  page,
}) => {
  await login(page);
  await page.goto('/notifications');
  await page.getByRole('button', { name: 'Tandai semua dibaca', exact: true }).click();
  await page.getByRole('link', { name: 'Tinjau penawaran', exact: true }).click();
  await expect(page).toHaveURL(/request-23\/replacement/);
  await page.goto('/requests?replacement=pending&page=2');
  await expect(page.getByRole('region', { name: 'Tabel Pembelian Barang' })).toContainText(
    'Rak Perangkat',
  );
  await page.reload();
  await expect(
    page.getByRole('link', { name: 'Tinjau penawaran Rak Perangkat', exact: true }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Tinjau penawaran Rak Perangkat', exact: true }).click();
  await page.getByRole('button', { name: 'Minta alternatif lain', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('alasan');
  await page
    .getByLabel('Alasan meminta alternatif lain (wajib jika tidak setuju)')
    .fill('Perlu ukuran rak lebih kecil.');
  await page.getByRole('button', { name: 'Minta alternatif lain', exact: true }).click();
  await page.goto('/dashboard');
  await expect(page.getByRole('region', { name: 'Perlu tanggapan Anda', exact: true })).toHaveCount(
    0,
  );
  await page.goto('/requests?replacement=pending');
  await expect(page.getByText('Tidak ada request yang sesuai.', { exact: true })).toBeVisible();
  await page.goto('/requests/request-23');
  await expect(page.getByRole('main')).toContainText('Alternatif lain diperlukan');
  await page.reload();
  await expect(page.getByRole('main')).toContainText('Perlu ukuran rak lebih kecil.');
});

test('new Admin offer reaches its owner through a direct notification and table marker', async ({
  page,
}) => {
  await login(page, 'admin');
  await expect(page.getByRole('region', { name: 'Perlu tanggapan Anda', exact: true })).toHaveCount(
    0,
  );
  await page.goto('/requests/request-19/replacement');
  await page.getByLabel('Tautan pengganti', { exact: true }).fill('https://example.test/garansi');
  await page
    .getByLabel('Alasan penggantian', { exact: true })
    .fill('Tautan berubah dengan garansi resmi.');
  await page.getByRole('button', { name: 'Kirim untuk ditinjau Pengaju', exact: true }).click();
  await page.getByRole('button', { name: 'Keluar', exact: true }).click();
  await login(page);
  await expect(
    page.getByRole('region', { name: 'Perlu tanggapan Anda', exact: true }),
  ).toContainText('Sistem Pendingin');
  await page.goto('/requests?replacement=pending');
  const row = page.getByRole('row').filter({ hasText: 'Sistem Pendingin' });
  await expect(row).toContainText('Perlu tanggapan Anda');
  await page.goto('/notifications');
  const notice = page
    .getByRole('article')
    .filter({ hasText: 'Penawaran pengganti Sistem Pendingin' });
  await notice.getByRole('link', { name: 'Tinjau penawaran', exact: true }).click();
  await expect(page).toHaveURL(/request-19\/replacement/);
  await expect(page.getByRole('button', { name: 'Setujui penawaran', exact: true })).toBeVisible();
});

test('queue caps at three and its full list persists filters and pagination', async ({ page }) => {
  await login(page);
  await page.evaluate(() => {
    const data = JSON.parse(sessionStorage.getItem('stas-rg-demo-v1') ?? '{}') as DemoSnapshot;
    const source = data.requests.find((row) => row.id === 'request-23');
    if (!source?.replacements[0]) throw new Error('Missing example offer');
    for (let index = 0; index < 3; index++) {
      data.requests.push({
        ...source,
        id: `extra-review-${index}`,
        item: `Barang contoh tinjauan ${index}`,
        replacements: [{ ...source.replacements[0], id: `extra-offer-${index}` }],
      });
    }
    sessionStorage.setItem('stas-rg-demo-v1', JSON.stringify(data));
  });
  await page.reload();
  const queue = page.getByRole('region', { name: 'Perlu tanggapan Anda', exact: true });
  await expect(queue.getByRole('link', { name: /^Tinjau penawaran/ })).toHaveCount(3);
  await queue.getByRole('link', { name: 'Lihat semua penawaran (4)', exact: true }).click();
  await expect(page).toHaveURL(/replacement=pending/);
  await expect(page.getByRole('table').getByRole('row')).toHaveCount(5);
  await page.getByRole('combobox', { name: 'Penawaran pengganti', exact: true }).click();
  await page.getByRole('option', { name: 'Semua penawaran', exact: true }).click();
  await expect(page).not.toHaveURL(/replacement=pending/);
  await page.goto('/requests?replacement=pending&page=2&size=5');
  await page.getByRole('combobox', { name: 'Penawaran pengganti', exact: true }).click();
  await page.getByRole('option', { name: 'Semua penawaran', exact: true }).click();
  await expect(page).not.toHaveURL(/[?&]page=/);
});
