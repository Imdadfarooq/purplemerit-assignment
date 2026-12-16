import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import { Image as ImageIcon, Warning } from '@phosphor-icons/react';
import { Modal } from '@/components/ui/Modal';
import s from './Onboarding.module.css';

const BOX = 376;
const RING = 280;
const RING_OFFSET = (BOX - RING) / 2;
const OUTPUT = 512;
const MAX_ZOOM = 3;

interface Props {
  file: File | null;
  /** 'crop' → cropper; 'failed' → "Upload failed" state of the same card. */
  state: 'crop' | 'failed';
  saving: boolean;
  onCancel: () => void;
  onSave: (blob: Blob) => void;
  onRetry: () => void;
}

/** "Crop your photo" / "Upload failed" card from 3f. Pure canvas crop — no extra dependency. */
export function CropPhotoModal({ file, state, saving, onCancel, onSave, onRetry }: Props) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1.5);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  // The crop math works in a fixed 376px space; on small screens the box is scaled visually.
  const frameRef = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(1);
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setK(Math.min(1, el.clientWidth / BOX)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [state]);

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => setImg(image);
    image.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const baseScale = img ? Math.max(BOX / img.naturalWidth, BOX / img.naturalHeight) : 1;
  const scale = baseScale * zoom;
  const dw = img ? img.naturalWidth * scale : BOX;
  const dh = img ? img.naturalHeight * scale : BOX;

  const clamp = useCallback(
    (x: number, y: number, w = dw, h = dh) => ({
      x: Math.min(RING_OFFSET, Math.max(RING_OFFSET + RING - w, x)),
      y: Math.min(RING_OFFSET, Math.max(RING_OFFSET + RING - h, y)),
    }),
    [dw, dh],
  );

  // Centre the image when it loads.
  useEffect(() => {
    if (img) setPos({ x: (BOX - img.naturalWidth * baseScale * 1.5) / 2, y: (BOX - img.naturalHeight * baseScale * 1.5) / 2 });
  }, [img, baseScale]);

  const setZoomKeepingCenter = (next: number) => {
    if (!img) return setZoom(next);
    const c = BOX / 2;
    const cx = (c - pos.x) / scale;
    const cy = (c - pos.y) / scale;
    const ns = baseScale * next;
    setZoom(next);
    setPos(clamp(c - cx * ns, c - cy * ns, img.naturalWidth * ns, img.naturalHeight * ns));
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, px: pos.x, py: pos.y };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    setPos(clamp(drag.current.px + (e.clientX - drag.current.x) / k, drag.current.py + (e.clientY - drag.current.y) / k));
  };
  const onPointerUp = () => (drag.current = null);

  const save = () => {
    if (!img) return;
    const canvas = document.createElement('canvas');
    canvas.width = OUTPUT;
    canvas.height = OUTPUT;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingQuality = 'high';
    const sx = (RING_OFFSET - pos.x) / scale;
    const sy = (RING_OFFSET - pos.y) / scale;
    const sw = RING / scale;
    ctx.drawImage(img, sx, sy, sw, sw, 0, 0, OUTPUT, OUTPUT);
    canvas.toBlob((blob) => blob && onSave(blob), 'image/png');
  };

  const failed = state === 'failed';
  return (
    <Modal open onClose={onCancel} labelledBy="crop-title" scrim="white" width={440} className={s.cropCard} dismissible={!saving}>
      <h2 id="crop-title" className={s.cropTitle}>
        {failed ? 'Upload failed' : 'Crop your photo'}
      </h2>
      <p className={s.cropSub}>{failed ? 'Check your connection and try again.' : 'For best results, use a PNG or JPG image at least 300 × 300px.'}</p>

      {failed ? (
        <div className={s.cropFailed}>
          <span className={s.cropFailedIcon}>
            <Warning size={28} color="#353241" />
          </span>
          <span>Upload failed</span>
        </div>
      ) : (
        <>
          <div ref={frameRef} className={s.cropFrame} style={{ height: BOX * k }}>
          <div
            className={s.cropBox}
            style={{ transform: `scale(${k})` }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            role="img"
            aria-label="Drag to reposition your photo"
          >
            {img && (
              <img
                src={img.src}
                alt=""
                draggable={false}
                className={s.cropImg}
                style={{ width: dw, height: dh, transform: `translate(${pos.x}px, ${pos.y}px)` }}
              />
            )}
            <svg className={s.cropMask} viewBox={`0 0 ${BOX} ${BOX}`} aria-hidden>
              <defs>
                <mask id="ring-hole">
                  <rect width={BOX} height={BOX} fill="#fff" />
                  <circle cx={BOX / 2} cy={BOX / 2} r={RING / 2} fill="#000" />
                </mask>
              </defs>
              <rect width={BOX} height={BOX} fill="rgba(255,255,255,0.35)" mask="url(#ring-hole)" />
              <circle cx={BOX / 2} cy={BOX / 2} r={RING / 2 - 1} fill="none" stroke="#fff" strokeWidth="2" />
            </svg>
          </div>
          </div>
          <div className={s.zoomRow}>
            <ImageIcon size={16} color="#353241" aria-hidden />
            <input
              type="range"
              className={s.zoom}
              min={1}
              max={MAX_ZOOM}
              step={0.01}
              value={zoom}
              aria-label="Zoom"
              style={{ ['--fill' as string]: `${((zoom - 1) / (MAX_ZOOM - 1)) * 100}%` }}
              onChange={(e) => setZoomKeepingCenter(Number(e.target.value))}
            />
            <ImageIcon size={20} color="#353241" aria-hidden />
          </div>
        </>
      )}

      <div className={s.cropActions}>
        <button type="button" className={s.cropCancel} onClick={onCancel} disabled={saving}>
          Cancel
        </button>
        <button type="button" className={s.cropSave} onClick={failed ? onRetry : save} disabled={saving || (!failed && !img)}>
          {saving ? <span className={s.btnSpinner} aria-label="Saving" /> : failed ? 'Try Again' : 'Save Photo'}
        </button>
      </div>
    </Modal>
  );
}
