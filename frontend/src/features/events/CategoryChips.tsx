import { EVENT_CATEGORIES } from '../../api/types';
import { categoryLabel } from '../../lib/labels';

interface CategoryChipsProps {
  selected: string;
  onSelect: (category: string) => void;
}

/** One-tap category shortcuts; they set the same filter as the Category field. */
export function CategoryChips({ selected, onSelect }: CategoryChipsProps) {
  const options = [{ value: '', label: 'All events' }, ...EVENT_CATEGORIES.map((c) => ({ value: c, label: categoryLabel(c) }))];

  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
      {options.map(({ value, label }) => {
        const active = selected === value;
        return (
          <button
            key={label}
            type="button"
            aria-pressed={active}
            onClick={() => onSelect(value)}
            className={`h-10 rounded-full border px-4 text-sm font-bold transition duration-150 ${
              active
                ? 'border-ink bg-ink text-canvas'
                : 'border-line-strong text-ink-muted hover:border-ink-faint hover:text-ink'
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
