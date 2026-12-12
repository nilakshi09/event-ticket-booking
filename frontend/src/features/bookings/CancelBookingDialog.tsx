import { useEffect, useState } from 'react';
import { ApiError } from '../../api/client';
import { bookingsApi } from '../../api/endpoints';
import type { Booking } from '../../api/types';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { useToast } from '../../components/Toast';
import { formatEventDate } from '../../lib/dates';
import { plural } from '../../lib/labels';
import { formatPrice } from '../../lib/money';

interface CancelBookingDialogProps {
  booking: Booking | null;
  onClose: () => void;
  onCancelled: () => void;
}

export function CancelBookingDialog({ booking, onClose, onCancelled }: CancelBookingDialogProps) {
  const toast = useToast();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => setError(null), [booking?.id]);

  async function handleCancel() {
    if (!booking) return;
    setBusy(true);
    setError(null);
    try {
      await bookingsApi.cancel(booking.id);
      toast('success', `Cancelled your booking for ${booking.event.name}`);
      onCancelled();
      onClose();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Something went wrong');
      // The booking may already be cancelled or the event may have started; show the latest state
      onCancelled();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={booking !== null} title="Cancel this booking?" description={booking?.event.name} onClose={onClose}>
      {booking && (
        <div className="flex flex-col gap-5">
          {error && <Alert>{error}</Alert>}
          <dl className="grid gap-3 rounded-xl border border-line bg-canvas/50 p-4 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-muted">Event</dt>
              <dd className="text-right">{formatEventDate(booking.event.startsAt)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-muted">Tickets</dt>
              <dd>{plural(booking.tickets, 'ticket')}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-muted">Total paid</dt>
              <dd className="font-bold tabular-nums">{formatPrice(booking.totalPricePaise)}</dd>
            </div>
          </dl>
          <p className="text-ink-muted">
            Your {plural(booking.tickets, 'seat')} will be released so others can book them. This can't be undone.
          </p>
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={onClose}>
              Keep booking
            </Button>
            {!error && (
              <Button variant="danger" busy={busy} onClick={handleCancel}>
                Cancel booking
              </Button>
            )}
          </div>
        </div>
      )}
    </Dialog>
  );
}
