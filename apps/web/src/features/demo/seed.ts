import type { DemoSnapshot } from './model';

export const demoAccounts = [
  { id: 'demo-admin', email: 'admin@gmail.com', password: 'admin123', role: 'admin' },
  { id: 'demo-pengaju', email: 'pengaju@gmail.com', password: 'pengaju123', role: 'pengaju' },
] as const;

export function createSeed(_now?: Date): DemoSnapshot {
  void _now;
  return {
    version: 1,
    demoRevision: 2,
    accountId: null,
    adminNoticeSeen: false,
    users: [],
    research: [],
    requests: [],
    notifications: [],
    rabDocuments: [],
  };
}
