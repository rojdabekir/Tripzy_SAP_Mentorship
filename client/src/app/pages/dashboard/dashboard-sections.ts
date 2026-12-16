export interface DashboardSection {
  path: string;
  title: string;
  icon: string;
  background: string;
}

export const DASHBOARD_SECTIONS = {
  reservations: {
    path: 'reservations',
    title: 'Reservations',
    icon: 'bi-ticket-perforated',
    background: '/images/dashboard/reservations-background.jpg',
  },
  activities: {
    path: 'activities',
    title: 'Activities',
    icon: 'bi-star',
    background: '/images/dashboard/activities-background.jpg',
  },
  budget: {
    path: 'budget',
    title: 'Budget',
    icon: 'bi-wallet2',
    background: '/images/dashboard/budget-background.jpg',
  },
  notes: {
    path: 'notes',
    title: 'Notes',
    icon: 'bi-journal-text',
    background: '/images/dashboard/notes-background.jpg',
  },
  checklist: {
    path: 'checklist',
    title: 'Checklist',
    icon: 'bi-check2-square',
    background: '/images/dashboard/checklist-background.jpg',
  },
} satisfies Record<string, DashboardSection>;
