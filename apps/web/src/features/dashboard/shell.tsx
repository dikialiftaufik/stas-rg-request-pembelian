import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { NavLink, Outlet, useLocation, Link } from 'react-router';
import { useDemoLogout } from '../auth/use-demo-logout';
import {
  ArrowRightStartOnRectangleIcon,
  Bars3Icon,
  BeakerIcon,
  BellIcon,
  ChevronDoubleLeftIcon,
  ChevronDoubleRightIcon,
  ShoppingCartIcon,
  Squares2X2Icon,
  UserIcon,
  UsersIcon,
} from '@heroicons/react/24/outline';
import { UtensilsCrossed } from 'lucide-react';
import logoUrl from '../../assets/brand/logo-secondary.png';
import logoMarkUrl from '../../assets/brand/logo-primary.png';
import { syncRequestsFromServer, syncResearchTypesFromServer } from '../demo/store';
import { useDemo } from '../demo/use-demo';
import { fetchRequestsApi } from '../requests/api';
import { fetchResearchTypesApi } from '../research-types/api';
import { Modal } from './shared';
import styles from './dashboard.module.css';

function SidebarContent({
  onNavigate,
  collapsed,
}: {
  onNavigate?: () => void;
  collapsed: boolean;
}) {
  const { user } = useDemo();
  const { mutate: logout } = useDemoLogout();
  const links = [
    { to: '/dashboard', label: 'Dashboard', icon: Squares2X2Icon },
    { to: '/requests', label: 'Pembelian Barang', icon: ShoppingCartIcon },
    { to: '/food-purchases', label: 'Pembelian Makanan', icon: UtensilsCrossed },
    ...(user?.role === 'admin'
      ? [
          { to: '/users', label: 'Manajemen Pengguna', icon: UsersIcon },
          { to: '/research-types', label: 'Jenis Riset', icon: BeakerIcon },
        ]
      : []),
  ];
  return (
    <>
      <div className={styles.sidebarBrand}>
        <img
          className={styles.brandFull}
          src={logoUrl}
          width={144}
          height={48}
          alt="STAS Research Group"
        />
        <img
          className={styles.brandMark}
          src={logoMarkUrl}
          width={40}
          height={40}
          alt="STAS Research Group"
        />
      </div>
      <nav className={styles.navigation} aria-label="Navigasi utama">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            className={styles.navItem ?? ''}
            key={to}
            to={to}
            aria-label={label}
            title={collapsed ? label : undefined}
            onClick={onNavigate}
          >
            <Icon aria-hidden="true" />
            <span className={styles.navText}>{label}</span>
          </NavLink>
        ))}
      </nav>
      <div className={styles.logoutArea}>
        <button
          className={styles.navItem}
          type="button"
          aria-label="Keluar"
          onClick={() => logout()}
        >
          <ArrowRightStartOnRectangleIcon aria-hidden="true" />
          <span className={styles.navText}>Keluar</span>
        </button>
      </div>
    </>
  );
}

export function DashboardShell() {
  const { data, user } = useDemo();
  const [collapsed, setCollapsed] = useState(false);
  const [overlay, setOverlay] = useState<'menu' | null>(null);
  const location = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const researchQuery = useQuery({
    queryKey: ['research-types'],
    queryFn: () => fetchResearchTypesApi(),
    enabled: Boolean(user),
    refetchInterval: 15000,
  });
  const requestsQuery = useQuery({
    queryKey: ['requests', user?.id],
    queryFn: () => fetchRequestsApi(),
    enabled: Boolean(user),
    refetchInterval: 8000,
  });
  useEffect(() => {
    if (researchQuery.data) {
      syncResearchTypesFromServer(researchQuery.data.data);
    }
  }, [researchQuery.data]);
  useEffect(() => {
    if (requestsQuery.data) {
      syncRequestsFromServer(requestsQuery.data);
    }
  }, [requestsQuery.data]);
  useEffect(() => {
    const previous = document.title;
    const titles = new Map(
      Object.entries({
        '/dashboard': 'Dashboard',
        '/requests': 'Pembelian Barang',
        '/food-purchases': 'Pembelian Makanan',
        '/users': 'Manajemen Pengguna',
        '/research-types': 'Jenis Riset',
        '/profile': 'Profil Pengguna',
        '/notifications': 'Notifikasi',
      }),
    );
    const path = location.pathname;
    const section = path.startsWith('/requests/rab')
      ? 'RAB'
      : path.startsWith('/food-purchases')
        ? 'Pembelian Makanan'
        : path.startsWith('/requests')
          ? 'Pembelian Barang'
          : path.startsWith('/users')
            ? 'Pengguna'
            : path.startsWith('/research-types')
              ? 'Jenis Riset'
              : 'STAS-RG';
    const tail = path.split('/').at(-1);
    const actionTitles = new Map([
      ['new', `Tambah ${section}`],
      ['edit', `Edit ${section}`],
      ['status', 'Ubah status pembelian'],
      ['invoice', 'Invoice Pembelian Barang'],
      ['replacement', 'Penawaran pengganti'],
      ['import', path.startsWith('/requests/rab') ? 'Impor RAB' : 'Impor Pembelian Barang'],
    ]);
    document.title = `${titles.get(path) ?? actionTitles.get(tail ?? '') ?? `Detail ${section}`} | STAS-RG Pembelian Barang`;
    let restored = 0;
    try {
      restored =
        Number(
          sessionStorage.getItem(`stas-scroll:${location.pathname}${window.location.search}`),
        ) || 0;
    } catch {
      /* Navigation works without storage. */
    }
    requestAnimationFrame(() => window.scrollTo(0, restored));
    if (!document.querySelector('[role="dialog"]')) {
      mainRef.current?.focus({ preventScroll: true });
    }
    return () => {
      document.title = previous;
    };
  }, [location.pathname]);
  if (!user) return null;
  const notifications = data.notifications.filter((item) => item.recipientId === user.id);
  const unread = notifications.filter((item) => !item.read).length;
  const close = () => setOverlay(null);
  return (
    <div className={`${styles.shell} ${collapsed ? styles.collapsed : ''}`}>
      <a className={styles.skipLink} href="#dashboard-content">
        Langsung ke konten
      </a>
      <aside className={styles.sidebar} aria-label="Menu aplikasi">
        <SidebarContent collapsed={collapsed} />
      </aside>
      <div className={styles.card}>
        <header className={styles.topbar}>
          <button
            className={`${styles.iconButton} ${styles.collapseButton}`}
            type="button"
            aria-label={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
            aria-expanded={!collapsed}
            onClick={() => setCollapsed((value) => !value)}
          >
            {collapsed ? (
              <ChevronDoubleRightIcon aria-hidden="true" />
            ) : (
              <ChevronDoubleLeftIcon aria-hidden="true" />
            )}
          </button>
          <span className={styles.workspaceName}>Request Pembelian</span>
          <button
            className={`${styles.iconButton} ${styles.menuButton}`}
            type="button"
            aria-label="Buka menu navigasi"
            aria-expanded={overlay === 'menu'}
            onClick={() => setOverlay('menu')}
          >
            <Bars3Icon aria-hidden="true" />
          </button>
          <Link
            className={`${styles.iconButton} ${styles.notificationButton}`}
            aria-label={`Notifikasi, ${unread} belum dibaca`}
            to="/notifications"
          >
            <BellIcon aria-hidden="true" />
            {unread > 0 && (
              <span className={styles.notificationCount} aria-hidden="true">
                {unread}
              </span>
            )}
          </Link>
          <Link
            className={styles.profileButton}
            aria-label={`Buka profil ${user.role === 'admin' ? 'Admin' : 'Pengaju'}`}
            to="/profile"
          >
            <span className={styles.avatar}>
              <UserIcon aria-hidden="true" />
            </span>
            {user.role === 'admin' ? 'Admin' : 'Pengaju'}
          </Link>
        </header>
        <main ref={mainRef} tabIndex={-1} className={styles.main} id="dashboard-content">
          <Outlet />
        </main>
      </div>
      {overlay === 'menu' && (
        <Modal title="Menu navigasi" onClose={close} drawer>
          <div className={styles.mobileMenu}>
            <SidebarContent collapsed={false} onNavigate={close} />
          </div>
        </Modal>
      )}
    </div>
  );
}
