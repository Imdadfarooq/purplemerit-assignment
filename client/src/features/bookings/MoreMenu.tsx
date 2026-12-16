import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { useCancelCalls } from './api';
import s from './MoreMenu.module.css';

/** C49 — Upcoming call · More menu (⋯). */
export function MoreMenu() {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const cancel = useCancelCalls();
  const toast = useToast();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className={s.wrap} ref={ref}>
      <button type="button" className={s.trigger} aria-label="More options" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        ⋯
      </button>
      {open && (
        <div className={s.menu} role="menu">
          <button
            role="menuitem"
            className={s.item}
            onClick={() => {
              setOpen(false);
              setConfirm(true);
            }}
          >
            Cancel all upcoming calls
          </button>
        </div>
      )}
      <Modal open={confirm} onClose={() => setConfirm(false)} labelledBy="cancel-all-title" width={440}>
        <div className={s.confirm}>
          <h2 id="cancel-all-title">Cancel all upcoming calls?</h2>
          <p>Everyone booked will be notified and refunded in full. This can’t be undone.</p>
          <div className={s.confirmActions}>
            <Button variant="secondary" size="lg" block onClick={() => setConfirm(false)}>
              Keep calls
            </Button>
            <Button
              variant="danger"
              size="md"
              block
              loading={cancel.isPending}
              onClick={() =>
                cancel.mutate('all-upcoming', {
                  onSuccess: (res) => {
                    setConfirm(false);
                    toast({ message: `${res.cancelled.length} call${res.cancelled.length === 1 ? '' : 's'} cancelled · everyone is refunded`, tone: 'successAlt' });
                  },
                })
              }
            >
              Cancel calls
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
