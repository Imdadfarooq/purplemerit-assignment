import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Calendar,
  CaretRight,
  CaretUpDown,
  ChartBar,
  ChatCircleDots,
  Handshake,
  House,
  Images,
  Lightning,
  List,
  PaintBrush,
  PencilSimple,
  SignOut,
  Wallet,
  X,
  type Icon,
} from '@phosphor-icons/react';
import { useAuth } from '@/auth/AuthProvider';
import { Avatar } from '@/components/ui/Avatar';
import { cx } from '@/lib/cx';
import { CallNotifications } from '../bookings/CallNotifications';
import s from './AppShell.module.css';

interface NavItem {
  to: string;
  label: string;
  icon: Icon;
  iconColor?: string;
  badge?: number;
}
const GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: 'OVERVIEW',
    items: [
      { to: '/dashboard', label: 'Home', icon: House },
      { to: '/bookings', label: 'Bookings', icon: Calendar },
      { to: '/messages', label: 'Messages', icon: ChatCircleDots, iconColor: '#353241' },
      { to: '/analytics', label: 'Analytics', icon: ChartBar },
    ],
  },
  {
    label: 'MAIN',
    items: [
      { to: '/brands', label: 'Brands & Work', icon: Handshake, badge: 3 },
      { to: '/dm-automation', label: 'DM Automation', icon: Lightning, iconColor: '#353241' },
      { to: '/scheduling', label: 'Scheduling Posts', icon: Images, iconColor: '#353241' },
    ],
  },
  {
    label: 'MORE',
    items: [
      { to: '/wallet', label: 'Wallet & Earnings', icon: Wallet },
      { to: '/learn', label: 'Learn & Earn', icon: BookOpen, iconColor: '#353241' },
    ],
  },
];

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const fullName = `${user?.firstName ?? ''} ${user?.lastName ?? ''}`.trim() || 'Creator';

  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => !menuRef.current?.contains(e.target as Node) && setMenu(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [menu]);

  return (
    <div className={s.sidebar}>
      <div className={s.brand}>
        <span className={s.brandMark} />
        <span>Creators.app</span>
      </div>

      <div className={s.siteGroup}>
        <p className={s.groupLabel} style={{ paddingLeft: 0 }}>
          YOUR WEBSITE
        </p>
        <a
          className={s.sitePill}
          href="/onboarding/website"
          onClick={(e) => {
            e.preventDefault();
            onNavigate?.();
            navigate('/onboarding/website');
          }}
          title="Customize your website"
        >
          <Avatar name={fullName} src={user?.avatarUrl} size={32} tone="dark" letters={2} fontSize={12} />
          <span className={s.siteUrl}>creators.app/{user?.username ?? 'you'}</span>
          <CaretRight size={16} color="#5F5F69" className={s.siteCaret} />
        </a>
      </div>

      <nav className={s.nav} aria-label="Main">
        {GROUPS.map((g) => (
          <div key={g.label} className={s.group}>
            <p className={s.groupLabel}>{g.label}</p>
            {g.items.map(({ to, label, icon: I, iconColor, badge }) => (
              <NavLink key={to} to={to} onClick={onNavigate} className={({ isActive }) => cx(s.item, isActive && s.active)}>
                <I size={16} color={iconColor ?? '#5F5F69'} aria-hidden />
                <span>{label}</span>
                {badge ? (
                  <span className={s.badge} aria-label={`${badge} new`}>
                    {badge}
                  </span>
                ) : null}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <div className={s.accountWrap} ref={menuRef}>
        {menu && (
          <div className={s.accountMenu} role="menu">
            <button
              role="menuitem"
              onClick={() => {
                setMenu(false);
                onNavigate?.();
                navigate('/onboarding/profile');
              }}
            >
              <PencilSimple size={16} /> Edit profile
            </button>
            <button
              role="menuitem"
              onClick={() => {
                setMenu(false);
                onNavigate?.();
                navigate('/onboarding/website');
              }}
            >
              <PaintBrush size={16} /> Customize website
            </button>
            <hr className={s.menuRule} />
            <button
              role="menuitem"
              onClick={async () => {
                await logout();
                navigate('/', { replace: true });
              }}
            >
              <SignOut size={16} /> Sign out
            </button>
          </div>
        )}
        <button className={s.account} onClick={() => setMenu((v) => !v)} aria-haspopup="menu" aria-expanded={menu}>
          <Avatar name={fullName} src={user?.avatarUrl} size={32} tone="dark" letters={2} fontSize={12} />
          <span className={s.accountText}>
            <span className={s.accountName}>{fullName}</span>
            <span className={s.accountEmail}>{user?.email ?? user?.phone}</span>
          </span>
          <CaretUpDown size={16} color="#5F5F69" />
        </button>
      </div>
    </div>
  );
}

export function AppShell() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const { user } = useAuth();
  useEffect(() => setOpen(false), [location.pathname]);

  return (
    <div className={s.shell}>
      <aside className={s.desktopSidebar}>
        <Sidebar />
      </aside>

      <header className={s.topbar}>
        <button className={s.menuBtn} onClick={() => setOpen(true)} aria-label="Open menu">
          <List size={22} color="#18171d" />
        </button>
        <div className={s.brand}>
          <span className={s.brandMark} />
          <span>Creators.app</span>
        </div>
        <Avatar name={`${user?.firstName ?? ''} ${user?.lastName ?? ''}`} src={user?.avatarUrl} size={32} tone="dark" letters={2} fontSize={12} />
      </header>

      {open && (
        <div className={s.drawerRoot}>
          <div className={s.drawerScrim} onClick={() => setOpen(false)} />
          <aside className={s.drawer} aria-label="Menu">
            <button className={s.drawerClose} onClick={() => setOpen(false)} aria-label="Close menu">
              <X size={18} />
            </button>
            <Sidebar onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <main className={s.main} id="main">
        <Outlet />
      </main>
      <CallNotifications />
    </div>
  );
}
