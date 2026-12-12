import { useEffect, useState } from 'react';
import { ApiError } from '../../api/client';
import { eventsApi } from '../../api/endpoints';
import type { TicketEvent } from '../../api/types';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { useToast } from '../../components/Toast';

interface DeleteEventDialogProps {
  event: TicketEvent | null;
  onClose: () => void;
  onDeleted: () => void;
}

export function DeleteEventDialog({ event, onClose, onDeleted }: DeleteEventDialogProps) {
  const toast = useToast();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => setError(null), [event?.id]);

  async function handleDelete() {
    if (!event) return;
    setBusy(true);
    setError(null);
    try {
      await eventsApi.remove(event.id);
      toast('success', `Deleted ${event.name}`);
      onDeleted();
      onClose();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={event !== null} title="Delete this event?" description={event?.name} onClose={onClose}>
      <div className="flex flex-col gap-5">
        {error ? (
          <Alert>{error}</Alert>
        ) : (
          <p className="text-ink-muted">
            It disappears from the events list and can't be booked any more. This can't be undone. Events with
            confirmed bookings can't be deleted.
          </p>
        )}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onClose}>
            {error ? 'Close' : 'Keep event'}
          </Button>
          {!error && (
            <Button variant="danger" busy={busy} onClick={handleDelete}>
              Delete event
            </Button>
          )}
        </div>
      </div>
    </Dialog>
  );
}
