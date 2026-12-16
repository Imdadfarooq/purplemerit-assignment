import { Check } from '@phosphor-icons/react';
import { cx } from '@/lib/cx';
import s from './Checkbox.module.css';

interface CheckboxProps {
  checked: boolean;
  onChange?: (checked: boolean) => void;
  size?: 18 | 20;
  disabled?: boolean;
  /** Greyed "already matches" look from the copy-hours popover. */
  muted?: boolean;
  label: string;
  hideLabel?: boolean;
}

export function Checkbox({ checked, onChange, size = 20, disabled, muted, label, hideLabel = true }: CheckboxProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={hideLabel ? label : undefined}
      disabled={disabled}
      onClick={() => onChange?.(!checked)}
      className={cx(s.box, checked && s.checked, muted && s.muted)}
      style={{ width: size, height: size }}
    >
      {(checked || muted) && <Check size={size === 20 ? 13 : 12} weight="bold" color={muted ? '#bebdc4' : '#fff'} />}
      {!hideLabel && <span>{label}</span>}
    </button>
  );
}
