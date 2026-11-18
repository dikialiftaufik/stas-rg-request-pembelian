import { afterEach, describe, expect, it, vi } from 'vitest';
import { advanceApiSession, apiBlob, apiRequest, onUnauthorized } from './api-client';

let unsubscribe: (() => void) | undefined;
afterEach(() => {
  unsubscribe?.();
  unsubscribe = undefined;
  vi.unstubAllGlobals();
});

const json = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

describe('API transport', () => {
  it('resolves the configured URL and sends JSON with the HttpOnly session cookie', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(json({ data: 'ok' }));
    vi.stubGlobal('fetch', fetchMock);
    expect(
      await apiRequest('/transport', { method: 'POST', body: JSON.stringify({ value: 1 }) }),
    ).toEqual({ data: 'ok' });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url instanceof URL ? url.href : typeof url === 'string' ? url : url.url).toMatch(
      /\/api\/v1\/transport$/,
    );
    expect(init?.credentials).toBe('include');
    expect(new Headers(init?.headers).get('Content-Type')).toBe('application/json');
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it('leaves multipart Content-Type boundaries to the browser', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(json({ data: 'uploaded' }));
    vi.stubGlobal('fetch', fetchMock);
    const body = new FormData();
    body.append('number', 'INV-001');
    await apiRequest('/transport', { method: 'PUT', body });
    expect(new Headers(fetchMock.mock.calls[0]?.[1]?.headers).has('Content-Type')).toBe(false);
  });

  it.each([
    new Response('<html>proxy error</html>', { headers: { 'Content-Type': 'text/html' } }),
    new Response('{invalid', { headers: { 'Content-Type': 'application/json' } }),
  ])(
    'rejects a malformed successful response instead of treating it as valid data',
    async (response) => {
      vi.stubGlobal('fetch', vi.fn<typeof fetch>().mockResolvedValue(response));
      await expect(apiRequest('/transport')).rejects.toMatchObject({
        status: 502,
        message: expect.stringContaining('tidak valid') as unknown,
      });
    },
  );

  it('distinguishes network errors, timeouts and caller cancellation', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new TypeError('network'))
      .mockRejectedValueOnce(new DOMException('timeout', 'TimeoutError'))
      .mockRejectedValueOnce(new DOMException('abort', 'AbortError'));
    vi.stubGlobal('fetch', fetchMock);
    await expect(apiRequest('/transport')).rejects.toMatchObject({
      status: 0,
      message: expect.stringContaining('Tidak dapat terhubung') as unknown,
    });
    await expect(apiRequest('/transport')).rejects.toMatchObject({
      status: 0,
      message: expect.stringContaining('terlalu lama') as unknown,
    });
    await expect(apiRequest('/transport', { signal: AbortSignal.abort() })).rejects.toMatchObject({
      status: 0,
      message: 'Permintaan dibatalkan.',
    });
  });

  it('does not expire an existing session when login credentials are rejected', async () => {
    const expired = vi.fn();
    unsubscribe = onUnauthorized(expired);
    vi.stubGlobal(
      'fetch',
      vi
        .fn<typeof fetch>()
        .mockResolvedValue(json({ message: 'ID/email atau password salah.' }, 401)),
    );
    await expect(apiRequest('/auth/login')).rejects.toMatchObject({ status: 401 });
    expect(expired).not.toHaveBeenCalled();
  });

  it('does not let a late 401 from an earlier session invalidate a newer login', async () => {
    const expired = vi.fn();
    unsubscribe = onUnauthorized(expired);
    let resolveResponse!: (response: Response) => void;
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>().mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveResponse = resolve;
          }),
      ),
    );
    const request = apiRequest('/transport');
    advanceApiSession();
    resolveResponse(json({ message: 'Sesi lama berakhir.' }, 401));
    await expect(request).rejects.toMatchObject({ status: 401 });
    expect(expired).not.toHaveBeenCalled();
  });

  it('checks authorization before returning downloaded document bytes', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>().mockResolvedValue(json({ message: 'Akses ditolak.' }, 403)),
    );
    await expect(apiBlob('/requests/other/invoice/file')).rejects.toMatchObject({
      status: 403,
      message: 'Akses ditolak.',
    });
  });
});
