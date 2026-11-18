import { authProvider } from '../features/auth/auth-provider';

export async function signInTestUser(role: 'admin' | 'pengaju' = 'admin') {
  const result = await authProvider.login({
    identifier: `${role}@gmail.com`,
    password: `${role}123`,
  });
  if (!result.success) throw new Error(result.error?.message ?? 'Test API login failed.');
}
