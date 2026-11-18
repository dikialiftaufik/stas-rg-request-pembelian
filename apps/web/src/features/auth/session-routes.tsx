import { useEffect, useSyncExternalStore } from 'react';
import { Link, Navigate, Outlet } from 'react-router';
import { useDemo } from '../demo/use-demo';
import { authSession } from './auth-provider';
import { LoginPage } from './login-page';
import styles from '../dashboard/dashboard.module.css';

function useSession() {
  const session = useSyncExternalStore(authSession.subscribe, authSession.getSnapshot);
  useEffect(() => {
    void authSession.ensure();
  }, [session.status]);
  return session;
}

function SessionProblem({ message }: { message: string | null }) {
  return (
    <section className="p-6">
      <p role="alert">{message ?? 'Sesi belum dapat diperiksa.'}</p>
      <button className={styles.primaryButton} onClick={() => void authSession.ensure(true)}>
        Coba lagi
      </button>
    </section>
  );
}

export function LoginRoute() {
  const session = useSession();
  if (session.status === 'idle' || session.status === 'loading') {
    return (
      <p className="p-6 text-sm" role="status" aria-live="polite">
        Memeriksa sesi aktif…
      </p>
    );
  }
  if (session.status === 'error') return <SessionProblem message={session.error} />;
  return session.status === 'authenticated' ? <Navigate to="/dashboard" replace /> : <LoginPage />;
}

export function SessionGate() {
  const session = useSession();
  if (session.status === 'idle' || session.status === 'loading') {
    return (
      <p className="p-6 text-sm" role="status" aria-live="polite">
        Memeriksa sesi aktif…
      </p>
    );
  }
  if (session.status === 'error') return <SessionProblem message={session.error} />;
  return session.status === 'authenticated' ? <Outlet /> : <Navigate to="/" replace />;
}

export function AdminGate() {
  const { user } = useDemo();
  return user?.role === 'admin' ? (
    <Outlet />
  ) : (
    <section>
      <h1 className={styles.sectionTitle}>Akses ditolak</h1>
      <p className={styles.pageDescription}>Halaman ini hanya tersedia untuk Admin.</p>
      <Link className={styles.primaryButton} to="/dashboard">
        Kembali ke Dashboard
      </Link>
    </section>
  );
}
