import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function login(page: Page, name: 'admin' | 'owner') {
  await page.goto('/');
  await page.getByLabel('ID / NIM / EMAIL').fill(name + '@browser-revision.test');
  await page.getByLabel('PASSWORD', { exact: true }).fill('browser-test-password');
  await page.getByRole('button', { name: 'Masuk ke Dashboard' }).click();
  await expect(
    page.getByRole('heading', { name: 'Dashboard', exact: true, includeHidden: true }),
  ).toBeAttached();
  const dismiss = page.getByRole('button', { name: 'Nanti saja' });
  if (name === 'admin' && (await dismiss.isVisible())) await dismiss.click();
}
async function logout(page: Page) {
  await page.getByRole('button', { name: 'Keluar', exact: true }).click();
  await expect(page.getByLabel('ID / NIM / EMAIL')).toBeVisible();
}
test('persists cancellation, requester proposals, Admin review, invoice columns and attribute filters through the real API', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await login(page, 'owner');
  await expect(page.getByRole('article', { name: 'Total dibatalkan', exact: true })).toContainText(
    '0',
  );
  await expect(
    page.getByRole('group', { name: 'Grafik total RAB dan nilai invoice' }),
  ).toBeVisible();
  await page.goto('/requests');
  const table = page.getByRole('table');
  await expect(table.getByRole('columnheader', { name: 'Aksi', exact: true })).toBeVisible();
  const headers = await table.getByRole('columnheader').allTextContents();
  expect(headers.at(-2)).toContain('Status pelaporan');
  expect(headers.at(-1)).toContain('Aksi');
  expect(headers.join(' ')).toContain('Total invoice');
  expect(headers.join(' ')).toContain('Tanggal invoice');
  expect(headers.join(' ')).toContain('Jenis');
  await expect(table.getByRole('row').filter({ hasText: 'Sensor invoice' })).toContainText(
    '75.000',
  );
  await page.getByRole('button', { name: 'Filter tabel' }).click();
  await page.getByLabel('Cari atribut').fill('barang');
  await page.getByRole('button', { name: 'Barang', exact: true }).click();
  await page.getByLabel('Nilai', { exact: true }).fill('pembatalan');
  await page.getByRole('button', { name: 'Terapkan', exact: true }).click();
  await expect(table.getByRole('row')).toHaveCount(2);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Barang: Mengandung pembatalan' })).toBeVisible();
  await page.getByRole('button', { name: 'Batalkan pembelian Sensor pembatalan' }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Batalkan pembelian', exact: true })
    .click();
  await expect(table.getByRole('row').filter({ hasText: 'Sensor pembatalan' })).toContainText(
    'Dibatalkan',
  );
  await page.goto('/dashboard');
  await expect(page.getByRole('article', { name: 'Total dibatalkan', exact: true })).toContainText(
    '1',
  );
  await logout(page);
  await login(page, 'admin');
  await page.goto('/requests/browser-revision-replacement/replacement');
  await page.getByLabel('Alasan barang tidak tersedia').fill('Stok penjual kosong.');
  await page.getByRole('button', { name: 'Minta link baru dari Pengaju' }).click();
  await expect(page.getByRole('main')).toContainText('Pengaju perlu mengirim link baru');
  await logout(page);
  await login(page, 'owner');
  await page.goto('/requests/browser-revision-replacement/replacement');
  await page
    .getByLabel('Tautan pengganti', { exact: true })
    .fill('https://example.test/replacement');
  await page.getByLabel('Harga satuan pengganti (Rp)').fill('125000');
  await page.getByLabel('Alasan penggantian', { exact: true }).fill('Barang sesuai spesifikasi.');
  await page.getByRole('button', { name: 'Kirim link untuk ditinjau Admin' }).click();
  await expect(page.getByRole('main')).toContainText('menunggu tinjauan');
  await logout(page);
  await login(page, 'admin');
  await page.goto('/requests/browser-revision-replacement/replacement');
  await page.getByRole('button', { name: 'Setujui link baru' }).click();
  await expect(page.getByRole('main')).toContainText('125.000');
  await page.reload();
  await expect(page.getByRole('main')).toContainText('125.000');
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }
  await page.screenshot({
    path: test.info().outputPath('purchase-revision-mobile.png'),
    fullPage: true,
  });
  const audit = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  expect(
    audit.violations.filter((item) => ['serious', 'critical'].includes(item.impact ?? '')),
  ).toEqual([]);
});
