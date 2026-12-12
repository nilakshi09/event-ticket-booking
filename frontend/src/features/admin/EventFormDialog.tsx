import { useEffect, useState, type FormEvent } from 'react';
import { ApiError } from '../../api/client';
import { eventsApi } from '../../api/endpoints';
import { EVENT_CATEGORIES, type TicketEvent } from '../../api/types';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { SelectField } from '../../components/ui/SelectField';
import { TextField } from '../../components/ui/TextField';
import { useToast } from '../../components/Toast';
import { categoryLabel } from '../../lib/labels';
import {
  apiFieldToFormField,
  changedFields,
  EMPTY_EVENT_FORM,
  formFromEvent,
  toEventInput,
  type EventFormErrors,
  type EventFormValues,
} from './eventForm';

interface EventFormDialogProps {
  /** null = closed, 'new' = create, an event = edit that event */
  target: TicketEvent | 'new' | null;
  onClose: () => void;
  onSaved: () => void;
}

export function EventFormDialog({ target, onClose, onSaved }: EventFormDialogProps) {
  const toast = useToast();
  const editing = target !== null && target !== 'new' ? target : null;
  const mode = editing ? 'edit' : 'create';

  const [values, setValues] = useState<EventFormValues>(EMPTY_EVENT_FORM);
  const [errors, setErrors] = useState<EventFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setValues(editing ? formFromEvent(editing) : EMPTY_EVENT_FORM);
    setErrors({});
    setFormError(null);
  }, [target, editing]);

  const update = (field: keyof EventFormValues) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setValues((current) => ({ ...current, [field]: e.target.value }));

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    const { input, errors: localErrors } = toEventInput(values, mode);
    setErrors(localErrors);
    if (Object.keys(localErrors).length > 0) return;

    const changes = editing ? changedFields(editing, input) : input;
    if (editing && Object.keys(changes).length === 0) {
      onClose(); // nothing to save
      return;
    }

    setBusy(true);
    try {
      const saved = editing ? await eventsApi.update(editing.id, changes) : await eventsApi.create(input);
      toast('success', editing ? `Saved changes to ${saved.name}` : `Created ${saved.name}`);
      onSaved();
      onClose();
    } catch (caught) {
      if (caught instanceof ApiError) {
        const fieldErrors: EventFormErrors = {};
        for (const detail of caught.details) {
          const field = apiFieldToFormField(detail.field);
          if (field) fieldErrors[field] = detail.message;
        }
        // A duplicate code comes back as a 409 without details; show it on the code field
        if (caught.code === 'EVENT_CODE_TAKEN') fieldErrors.code = caught.message;
        setErrors(fieldErrors);
        if (Object.keys(fieldErrors).length === 0) setFormError(caught.message);
      } else {
        setFormError('Something went wrong');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={target !== null}
      title={editing ? 'Edit event' : 'New event'}
      description={editing ? `${editing.code}, ${editing.seatsAvailable} seats available` : 'It goes on sale as soon as you create it.'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
        {formError && <Alert>{formError}</Alert>}
        <TextField label="Event name" value={values.name} onChange={update('name')} error={errors.name} autoFocus />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            label="Code"
            value={values.code}
            onChange={update('code')}
            error={errors.code}
            hint="3–20 letters, digits or hyphens"
          />
          <SelectField label="Category" value={values.category} onChange={update('category')} error={errors.category}>
            {EVENT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {categoryLabel(category)}
              </option>
            ))}
          </SelectField>
        </div>
        <TextField label="Venue" value={values.venue} onChange={update('venue')} error={errors.venue} />
        <TextField
          label="Starts at"
          type="datetime-local"
          value={values.startsAt}
          onChange={update('startsAt')}
          error={errors.startsAt}
          hint="Your local time"
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            label="Ticket price (₹)"
            inputMode="decimal"
            value={values.price}
            onChange={update('price')}
            error={errors.price}
            hint="0 for a free event"
          />
          {editing ? (
            <TextField
              label="Seats available"
              value={values.seats}
              disabled
              hint="Change with Add seats"
            />
          ) : (
            <TextField label="Seats" inputMode="numeric" value={values.seats} onChange={update('seats')} error={errors.seats} />
          )}
        </div>
        <div className="mt-1 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" busy={busy}>
            {editing ? 'Save changes' : 'Create event'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
