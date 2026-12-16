import { useAuth } from '@/auth/AuthProvider';
import s from './DashboardHome.module.css';

const greeting = () => {
  const h = Number(new Intl.DateTimeFormat('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Asia/Kolkata' }).format(new Date()));
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

/** "Main (placeholder dashboard)" from C51 — the home screen is out of scope, so it's a skeleton. */
export function DashboardHome() {
  const { user } = useAuth();
  return (
    <div className={s.page}>
      <h1 className={s.title}>
        {greeting()}, {user?.firstName || 'there'}
      </h1>
      <p className={s.sub}>Here’s what’s happening with your page today.</p>
      <div className={s.stats}>
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className={s.card}>
            <span className={s.barStrong} style={{ width: 90 }} />
            <span className={s.value} />
          </div>
        ))}
      </div>
      <div className={s.row}>
        {Array.from({ length: 2 }, (_, i) => (
          <div key={i} className={s.big}>
            {[320, 220, 320, 220, 320, 220].map((w, j) => (
              <span key={j} className={j === 0 ? s.barStrong : s.bar} style={{ width: w }} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
