import { Spinner } from '@/components/ui/Spinner';
import { useAvailability } from './api';
import { BookingsIntro } from './BookingsIntro';
import { CallsLanding } from './CallsLanding';

/** First visit → intro (C0); once hours are saved → calls landing (C1). */
export function BookingsPage() {
  const { data, isLoading } = useAvailability();
  if (isLoading)
    return (
      <div style={{ minHeight: '60dvh', display: 'grid', placeItems: 'center' }}>
        <Spinner size={24} />
      </div>
    );
  return data?.bookingsSetUp ? <CallsLanding /> : <BookingsIntro />;
}
