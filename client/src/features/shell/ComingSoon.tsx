import { useLocation } from 'react-router-dom';
import s from './ComingSoon.module.css';

export function ComingSoon() {
  const { pathname } = useLocation();
  const name = pathname.replace('/', '').replace(/-/g, ' ');
  return (
    <div className={s.wrap}>
      <h1>{name.charAt(0).toUpperCase() + name.slice(1)}</h1>
      <p>This section isn’t part of this build yet.</p>
    </div>
  );
}
