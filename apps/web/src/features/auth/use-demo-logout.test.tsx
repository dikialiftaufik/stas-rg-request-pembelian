import { act, renderHook } from '@testing-library/react';
import { useQueryClient } from '@tanstack/react-query';
import { expect, it } from 'vitest';
import { AppProviders } from '@/test/app-providers';
import { useDemoLogout } from './use-demo-logout';
import { currentUser, getSnapshot } from '../demo/store';
import { signInTestUser } from '@/test/auth';

it('logout menghapus sesi serta cache data akun dan request', async () => {
  await signInTestUser();
  const { result } = renderHook(() => ({ client: useQueryClient(), logout: useDemoLogout() }), {
    wrapper: AppProviders,
  });
  result.current.client.setQueryData(['private-user-data'], { name: 'Administrator' });
  await act(async () => {
    await result.current.logout.mutateAsync();
  });
  expect(currentUser()).toBeNull();
  expect(result.current.client.getQueryData(['private-user-data'])).toBeUndefined();
  expect(result.current.client.getMutationCache().getAll()).toHaveLength(0);
  expect(getSnapshot().requests).toHaveLength(0);
  expect(getSnapshot().notifications).toHaveLength(0);
});
