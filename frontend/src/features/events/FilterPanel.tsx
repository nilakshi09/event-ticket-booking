import { useState, type FormEvent } from 'react';
import { EVENT_CATEGORIES } from '../../api/types';
import { Button } from '../../components/ui/Button';
import { Icon } from '../../components/ui/Icon';
import { Panel } from '../../components/ui/Panel';
import { SelectField } from '../../components/ui/SelectField';
import { TextField } from '../../components/ui/TextField';
import { helpClasses, labelClasses } from '../../components/ui/fieldStyles';
import { categoryLabel } from '../../lib/labels';
import { EMPTY_FILTERS, hasActiveFilters, type FilterErrors, type FilterValues } from './filters';

interface FilterPanelProps {
  initial: FilterValues;
  errors: FilterErrors;
  onSearch: (values: FilterValues) => void;
}

/**
 * One column on phones, two on tablets, four on desktop:
 *   name | venue | category | price range
 *   from | to    |        actions
 */
export function FilterPanel({ initial, errors, onSearch }: FilterPanelProps) {
  const [values, setValues] = useState(initial);
  // Phones show only the name search until asked for more; wider screens always show everything
  const advancedCount = countAdvanced(initial);
  const [showAdvanced, setShowAdvanced] = useState(advancedCount > 0);

  const update = (field: keyof FilterValues) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setValues((current) => ({ ...current, [field]: e.target.value }));

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onSearch(values);
  }

  function handleClear() {
    setValues(EMPTY_FILTERS);
    onSearch(EMPTY_FILTERS);
  }

  const priceError = errors.minPrice ?? errors.maxPrice;

  return (
    <Panel>
      <form onSubmit={handleSubmit} role="search" aria-label="Search events" noValidate>
        <div className="grid gap-x-5 gap-y-5 md:grid-cols-2 lg:grid-cols-4">
          <TextField label="Event name" value={values.name} onChange={update('name')} placeholder="e.g. Indie Night" />

          <button
            type="button"
            onClick={() => setShowAdvanced((shown) => !shown)}
            aria-expanded={showAdvanced}
            aria-controls="advanced-filters"
            className="-my-1 flex items-center justify-between rounded-xl px-1 py-1 text-sm font-bold text-ink-muted transition hover:text-ink md:hidden"
          >
            <span>
              {showAdvanced ? 'Fewer filters' : 'More filters'}
              {advancedCount > 0 && <span className="ml-2 rounded-full bg-raised px-2 py-0.5 text-xs text-ink">{advancedCount} on</span>}
            </span>
            <svg aria-hidden viewBox="0 0 20 20" className={`size-4 transition-transform ${showAdvanced ? 'rotate-180' : ''}`}>
              <path d="m5 7.5 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          <div id="advanced-filters" className={`${showAdvanced ? 'grid' : 'hidden'} gap-5 md:contents`}>
            <TextField label="Venue or city" value={values.venue} onChange={update('venue')} placeholder="e.g. Indore" />
            <SelectField label="Category" value={values.category} onChange={update('category')} error={errors.category}>
              <option value="">Any category</option>
              {EVENT_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {categoryLabel(category)}
                </option>
              ))}
            </SelectField>

            <fieldset className="flex min-w-0 flex-col gap-2">
              <legend className={`${labelClasses} mb-2`}>Price per ticket (₹)</legend>
              <div className="flex items-start gap-2">
                <TextField label="Minimum price in rupees" hideLabel placeholder="Min" inputMode="decimal" value={values.minPrice} onChange={update('minPrice')} className="flex-1" invalid={Boolean(errors.minPrice)} />
                <span className="mt-2.5 text-ink-faint" aria-hidden>
                  to
                </span>
                <TextField label="Maximum price in rupees" hideLabel placeholder="Max" inputMode="decimal" value={values.maxPrice} onChange={update('maxPrice')} className="flex-1" invalid={Boolean(errors.maxPrice)} />
              </div>
              {priceError && <p className={`${helpClasses} text-danger`}>{priceError}</p>}
            </fieldset>

            <TextField label="From" type="date" value={values.from} onChange={update('from')} error={errors.from} />
            <TextField label="To" type="date" value={values.to} onChange={update('to')} error={errors.to} />
          </div>

          <div className="flex flex-col-reverse gap-3 self-end sm:flex-row sm:justify-end md:col-span-2">
            {hasActiveFilters(values) && (
              <Button variant="ghost" onClick={handleClear}>
                Clear filters
              </Button>
            )}
            <Button type="submit" variant="secondary" className="sm:min-w-36">
              <Icon name="search" className="size-4" />
              Search
            </Button>
          </div>
        </div>
      </form>
    </Panel>
  );
}

/** Filters other than the name, which phones keep tucked away behind "More filters". */
function countAdvanced(values: FilterValues): number {
  const { name: _name, ...advanced } = values;
  return Object.values(advanced).filter((value) => value.trim() !== '').length;
}
