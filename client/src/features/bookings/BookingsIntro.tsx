import { Link } from 'react-router-dom';
import { ArrowUpRight, Calendar, Handshake } from '@phosphor-icons/react';
import s from './BookingsIntro.module.css';

/** C0 (alt) — Bookings: First-time intro (Hero + Get started). */
export function BookingsIntro() {
  return (
    <div className={s.page}>
      <header className={s.header}>
        <h1>Bookings</h1>
        <p>Get booked for 1:1 calls by fans and brands.</p>
      </header>

      <section className={s.hero} aria-labelledby="intro-title">
        <div className={s.copy}>
          <p className={s.eyebrow}>BOOKINGS · 1:1 CALLS</p>
          <h2 id="intro-title" className={s.title}>
            Get paid for your time,
            <br />
            and let brands come to you
          </h2>
          <p className={s.lead}>
            Fans book paid video or voice calls with you. Brands book calls to talk collabs. You set the hours and prices — and approve every request.
          </p>
          <div>
            <Link to="/bookings/availability" className={s.cta}>
              Set up bookings
              <ArrowUpRight size={16} color="#18171d" weight="bold" />
            </Link>
          </div>
          <p className={s.note}>Takes about 3 minutes. Nothing goes live until you share your link.</p>
        </div>

        <div className={s.visual} aria-hidden>
          <span className={s.ring} style={{ left: 20, top: -60, width: 420, height: 420, borderColor: 'rgba(255,255,255,0.07)' }} />
          <span className={s.ring} style={{ left: 80, top: 0, width: 300, height: 300, borderColor: 'rgba(255,255,255,0.09)' }} />
          <span className={s.ring} style={{ left: 140, top: 60, width: 180, height: 180, borderColor: 'rgba(255,255,255,0.12)' }} />
          <div className={s.preview}>
            <div className={s.previewTop}>
              <span className={s.previewAvatar}>P</span>
              <span className={s.previewWho}>
                <strong>Priya Sharma</strong>
                <span>Video · 30 min · Thu 4:00 PM</span>
              </span>
              <strong className={s.previewPrice}>₹1,500</strong>
            </div>
            <div className={s.previewActions}>
              <span className={s.previewDecline}>Decline</span>
              <span className={s.previewAccept}>Accept</span>
            </div>
          </div>
          <div className={s.tag}>
            <Handshake size={12} color="#18171d" />
            Nike wants a collab call
          </div>
        </div>
      </section>

      <section className={s.steps} aria-labelledby="steps-title">
        <div className={s.stepsHead}>
          <p id="steps-title">GET STARTED · 2 STEPS</p>
          <span className={s.spacer} />
          <span className={s.progress} aria-hidden>
            <span />
            <span />
          </span>
          <span className={s.done}>0 of 2 done</span>
        </div>
        <div className={s.stepRow}>
          <div className={s.step}>
            <span className={s.num}>1</span>
            <h3>Set your hours &amp; prices</h3>
            <p>Pick when people can book you and what each call costs — all on one page.</p>
            <span className={s.stepSpacer} />
            <Link to="/bookings/availability" className={s.stepBtn}>
              <Calendar size={14} color="#fff" />
              Set hours &amp; prices
            </Link>
          </div>
          <div className={s.step}>
            <span className={s.num}>2</span>
            <div className={s.titleRow}>
              <h3>Let AI take brand calls</h3>
              <span className={s.optional}>Optional</span>
            </div>
            <p>Your AI agent talks in your voice, finds out budget and timeline, and sends you a summary.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
