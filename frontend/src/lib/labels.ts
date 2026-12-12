import type { EventCategory } from '../api/types';

const CATEGORY_LABELS: Record<EventCategory, string> = {
  CONCERT: 'Concert',
  CONFERENCE: 'Conference',
  SPORTS: 'Sports',
  THEATRE: 'Theatre',
  OTHER: 'Other',
};

export function categoryLabel(category: EventCategory): string {
  return CATEGORY_LABELS[category];
}

/** "1 ticket", "3 tickets" */
export function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}
