import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, Image as ImageIcon, LinkSimple, PaperPlaneTilt } from '@phosphor-icons/react';
import { useAuth } from '@/auth/AuthProvider';
import { useToast } from '@/components/ui/Toast';
import { api, ApiError } from '@/lib/api';
import { cx } from '@/lib/cx';
import type { User } from '@/lib/types';
import s from './Website.module.css';

const COLORS: { id: User['website']['color']; label: string; hex: string }[] = [
  { id: 'purple', label: 'Purple', hex: '#592eff' },
  { id: 'charcoal', label: 'Charcoal', hex: '#000100' },
  { id: 'orange', label: 'Orange', hex: '#ff4d00' },
  { id: 'red', label: 'Red', hex: '#e9281f' },
];
const FONTS: { id: User['website']['font']; family: string }[] = [
  { id: 'Geist', family: "'Geist Sans', sans-serif" },
  { id: 'Figtree', family: "'Figtree', sans-serif" },
  { id: 'DM Sans', family: "'DM Sans', sans-serif" },
  { id: 'Urbanist', family: "'Urbanist', sans-serif" },
];
const PREVIEW_W = 800;

/** 3g — Your Website (Preview + Customize). */
export function WebsitePage() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [color, setColor] = useState<User['website']['color']>(user?.website.color ?? 'purple');
  const [font, setFont] = useState<User['website']['font']>(user?.website.font ?? 'Geist');
  const [saving, setSaving] = useState<'build' | 'skip' | null>(null);
  // Reached again from the sidebar / account menu after onboarding: save or go back, nothing to skip.
  const editing = Boolean(user?.onboarding.websiteCompleted);

  // Scale the 800px browser mock down on narrow screens.
  const frame = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(1);
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setK(Math.min(1, el.clientWidth / PREVIEW_W)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const accent = COLORS.find((c) => c.id === color)!.hex;
  const family = FONTS.find((f) => f.id === font)!.family;

  async function finish(kind: 'build' | 'skip') {
    if (editing && kind === 'skip') return navigate('/dashboard');
    setSaving(kind);
    try {
      const res = await api<{ user: User }>('/profile/website', { method: 'PUT', body: { color, font, completed: true } });
      setUser(res.user);
      if (kind === 'build') toast({ message: editing ? 'Website updated' : 'Your website is ready — you can keep editing it anytime.' });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      toast({ message: err instanceof ApiError ? err.message : 'Could not save.', tone: 'error' });
    } finally {
      setSaving(null);
    }
  }

  const handle = user?.username ?? 'username';

  return (
    <main className={s.page}>
      <header className={s.header}>
        <h1>Here&apos;s your website</h1>
        <p>Preview and customize the look — you can always change this later.</p>
      </header>

      <div className={s.layout}>
        <div className={s.previewCol}>
          <div ref={frame} className={s.previewFrame} style={{ height: 763 * k }}>
            <div className={s.browser} style={{ transform: `scale(${k})` }} aria-label="Website preview" role="img">
              <div className={s.chrome}>
                <span className={s.dot} />
                <span className={s.dot} />
                <span className={s.dot} />
                <span className={s.url}>creators.app/{handle}</span>
              </div>
              <div className={s.site}>
                <div className={s.siteHeader} style={{ fontFamily: family }}>
                  <span className={s.tabActive}>Home</span>
                  <span className={s.tab}>Exclusive</span>
                  <span className={s.siteSpacer} />
                  <span className={s.siteLogin}>Log In</span>
                  <span className={s.siteJoin} style={{ background: accent }}>
                    Join
                  </span>
                  <span className={s.siteShare}>
                    <PaperPlaneTilt size={9} color="#353241" />
                  </span>
                </div>
                <img className={s.siteBody} src="/website-preview/body.png" alt="" draggable={false} />
                <div className={s.scrollTrack}>
                  <div className={s.scrollThumb} />
                </div>
              </div>
            </div>
          </div>
          <div className={s.actions}>
            <button type="button" className={s.build} onClick={() => finish('build')} disabled={Boolean(saving)}>
              {saving === 'build' ? 'Saving…' : editing ? 'Save changes' : 'Complete Building the Website'}
            </button>
            <button type="button" className={s.skip} onClick={() => finish('skip')} disabled={Boolean(saving)}>
              {saving === 'skip' ? 'Saving…' : editing ? 'Back to Dashboard' : 'Skip to Dashboard'}
            </button>
          </div>
        </div>

        <aside className={s.side}>
          <section className={s.panel} aria-labelledby="customize-title">
            <h2 id="customize-title" className={s.panelTitle}>
              Make it yours
            </h2>
            <p className={s.panelSub}>Pick a look for your site. You can change this anytime.</p>
            <p className={s.groupLabel} id="color-label">
              Color
            </p>
            <div className={s.swatches} role="radiogroup" aria-labelledby="color-label">
              {COLORS.map((c) => (
                <button key={c.id} type="button" role="radio" aria-checked={color === c.id} className={s.swatch} onClick={() => setColor(c.id)}>
                  <span className={cx(s.swatchRing, color === c.id && s.swatchOn)}>
                    <span style={{ background: c.hex }} />
                  </span>
                  <span className={s.swatchLabel}>{c.label}</span>
                </button>
              ))}
            </div>
            <p className={s.groupLabel} id="font-label">
              Font
            </p>
            <div className={s.fonts} role="radiogroup" aria-labelledby="font-label">
              {FONTS.map((f) => (
                <button key={f.id} type="button" role="radio" aria-checked={font === f.id} className={cx(s.font, font === f.id && s.fontOn)} onClick={() => setFont(f.id)}>
                  <span className={s.aa} style={{ fontFamily: f.family }}>
                    Aa
                  </span>
                  <span>{f.id}</span>
                </button>
              ))}
            </div>
          </section>
          <section className={s.features} aria-label="What you can do">
            <p>
              <ImageIcon size={19} color="#353241" /> Post exclusive content for your subscribers
            </p>
            <p>
              <CreditCard size={19} color="#353241" /> Sell memberships &amp; one-off unlocks
            </p>
            <p>
              <LinkSimple size={19} color="#353241" /> Replace every other bio link with this one
            </p>
          </section>
        </aside>
      </div>
    </main>
  );
}
