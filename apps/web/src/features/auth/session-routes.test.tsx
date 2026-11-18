import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { App } from '@/App';
import { AppProviders } from '@/test/app-providers';
import { apiServer, testApi } from '@/test/api-server';
import { createDemoFixture } from '@/test/demo-fixture';
import { setAuthenticatedUserSession } from '../demo/store';

function renderDashboard() {
  window.history.replaceState({}, '', '/dashboard');
  render(
    <AppProviders>
      <App />
    </AppProviders>,
  );
}

it('does not expose cached protected content before a server session is verified', async () => {
  setAuthenticatedUserSession(createDemoFixture().users[0]!);
  renderDashboard();
  expect(screen.getByRole('status')).toHaveTextContent('Memeriksa sesi aktif');
  expect(screen.queryByRole('heading', { name: 'Dashboard' })).not.toBeInTheDocument();
  expect(await screen.findByLabelText('ID / NIM / EMAIL')).toBeVisible();
  expect(window.location.pathname).toBe('/');
});

it('offers retry after an API failure and renders the workspace only after it succeeds', async () => {
  testApi.authenticate('admin');
  apiServer.use(
    http.get('*/api/v1/auth/me', () =>
      HttpResponse.json({ message: 'Server sementara tidak tersedia.' }, { status: 503 }),
    ),
  );
  renderDashboard();
  expect(await screen.findByRole('alert')).toHaveTextContent('Server sementara tidak tersedia.');
  expect(screen.queryByRole('heading', { name: 'Dashboard' })).not.toBeInTheDocument();
  apiServer.resetHandlers();
  await userEvent.setup().click(screen.getByRole('button', { name: 'Coba lagi' }));
  expect(await screen.findByRole('dialog', { name: 'Pemberitahuan Request' })).toBeVisible();
  await userEvent.setup().click(screen.getByRole('button', { name: 'Nanti saja' }));
  expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeVisible();
});
