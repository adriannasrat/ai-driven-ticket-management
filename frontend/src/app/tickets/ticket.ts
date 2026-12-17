export interface Ticket {
  id: number;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  createdAt: string;
  createdBy: string;
  aiCategory: string | null;
  aiPriority: string | null;
  reviewedAt: string | null;
  reply: string | null;
  repliedAt: string | null;
  hasUnreadReply: boolean;
}

// Svenska namn för värdena som API:t skickar.
export const categories: Record<string, string> = {
  Plumbing: 'VVS',
  Electrical: 'El',
  Heating: 'Värme',
  Ventilation: 'Ventilation',
  Locks: 'Lås',
  Other: 'Övrigt',
};

export const priorities: Record<string, string> = {
  Low: 'Låg',
  Medium: 'Normal',
  High: 'Hög',
  Urgent: 'Akut',
};

export const statuses: Record<string, string> = {
  New: 'Ny',
  InProgress: 'Pågår',
  Resolved: 'Åtgärdad',
  Closed: 'Stängd',
};

export interface SuggestedReply {
  reply: string;
  sources: { id: number; title: string; content: string }[];
}
