import { useEffect, useState, type FormEvent } from 'react';
import { ApiError } from '../../api/client';
import { eventsApi } from '../../api/endpoints';
import type { TicketEvent } from '../../api/types';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { TextField } from '../../components/ui/TextField';
import { useToast } from '../../components/Toast';
import { plural } from '../../lib/labels';

interface AddSeatsDialogProps {
  event: TicketEvent | null;
  onClose: () => void;
  onSaved: () => void;
}

export function AddSeatsDialog({ event, onClose, onSaved }: AddSeatsDialogProps) {
  const toast = useToast();
  const [seats, setSeats] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setSeats('');
    setError(null);
  }, [event?.id]);

  const amount = /^\d+$/.test(seats.trim()) ? Number(seats) : null;
  const valid = amount !== null && amount >= 1;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!event) return;
    if (!valid) {
      setError('Enter a whole number of seats, at least 1');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const updated = await eventsApi.addSeats(event.id, amount);
      toast('success', `Added ${plural(amount, 'seat')} to ${updated.name}`);
      onSaved();
      onClose();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={event !== null} title="Add seats" description={event?.name} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
        <TextField
          label="Seats to add"
          inputMode="numeric"
          value={seats}
          onChange={(e) => setSeats(e.target.value)}
          error={error ?? undefined}
          autoFocus
        />
        {event && (
          <div className="flex items-center justify-between rounded-xl border border-line bg-canvas/50 px-4 py-3">
            <span className="text-ink-muted">Seats available</span>
            <span className="font-display text-xl font-bold tabular-nums">
              {event.seatsAvailable}
              {valid && (
                <>
                  <span className="mx-2 text-ink-faint" aria-hidden>
                    →
                  </span>
                  <span className="sr-only"> will become </span>
                  {event.seatsAvailable + amount}
                </>
              )}
            </span>
          </div>
        )}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" busy={busy}>
            {valid ? `Add ${plural(amount, 'seat')}` : 'Add seats'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
