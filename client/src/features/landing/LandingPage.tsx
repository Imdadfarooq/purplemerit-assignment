import { Link } from 'react-router-dom';
import s from './LandingPage.module.css';

/** "Landing Page — Lo-Fi (Dummy)" from the design. Also used (blurred) behind the auth modal. */
export function LandingPage({ inert = false }: { inert?: boolean }) {
  const Tag = inert ? 'span' : Link;
  return (
    <div className={s.page} aria-hidden={inert || undefined}>
      <header className={s.nav}>
        <div className={s.logo} aria-label="Logo" />
        <nav className={s.links} aria-label="Primary">
          {['Nav 1', 'Nav 2', 'Nav 3', 'Nav 4'].map((n) => (
            <a key={n} href="#" tabIndex={inert ? -1 : undefined} onClick={(e) => e.preventDefault()}>
              {n}
            </a>
          ))}
        </nav>
        <div className={s.right}>
          <Tag to="/signin" className={s.signIn} tabIndex={inert ? -1 : undefined}>
            Sign In
          </Tag>
          <Tag to="/signin" className={s.join} tabIndex={inert ? -1 : undefined}>
            Join as a Creator
          </Tag>
        </div>
      </header>
      <main className={s.hero}>
        <p className={s.eyebrow}>PLACEHOLDER EYEBROW TEXT</p>
        <h1 className={s.title}>Lo-Fi Dummy Headline Goes Here</h1>
        <p className={s.copy}>
          Placeholder supporting copy for the dummy landing page. This text stands in for real messaging until content is finalized.
        </p>
        <div className={s.ctas}>
          <Tag to="/signin" className={s.primary} tabIndex={inert ? -1 : undefined}>
            Get Started
          </Tag>
          <a href="#" className={s.secondary} tabIndex={inert ? -1 : undefined} onClick={(e) => e.preventDefault()}>
            Learn More
          </a>
        </div>
        <div className={s.image}>IMAGE PLACEHOLDER</div>
      </main>
    </div>
  );
}
