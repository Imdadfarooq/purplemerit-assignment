import s from './Spinner.module.css';

export const Spinner = ({ size = 20 }: { size?: number }) => (
  <span className={s.spinner} style={{ width: size, height: size }} role="status" aria-label="Loading" />
);

export const FullPageSpinner = () => (
  <div className={s.full}>
    <Spinner size={28} />
  </div>
);
