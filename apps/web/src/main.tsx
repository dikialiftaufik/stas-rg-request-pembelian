import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource/jetbrains-mono/400.css';
import './styles/globals.css';
import { App } from './App';
import { createAppRouter } from './router';
import { RouterProvider } from 'react-router';
import { clientEnvironment } from './lib/environment';

async function bootstrap() {
  if (import.meta.env.DEV && clientEnvironment.enableMocks) {
    const { worker } = await import('./mocks/browser');
    await worker.start({ onUnhandledFrame: 'bypass' });
  } else if (clientEnvironment.mockFoodPurchases) {
    // Juga di produksi: Pembelian Makanan belum punya backend. Gagal start tidak boleh memblokir aplikasi.
    try {
      const { foodOnlyWorker } = await import('./mocks/browser');
      await foodOnlyWorker.start({ onUnhandledFrame: 'bypass', quiet: true });
    } catch {
      /* Aplikasi tetap dimuat; halaman Pembelian Makanan akan menampilkan galat muat. */
    }
  }

  const root = document.getElementById('root');
  if (!root) throw new Error('Elemen root frontend tidak ditemukan.');

  const router = createAppRouter(<App />);
  createRoot(root).render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>,
  );
}

void bootstrap();
