export type LinkPurpose = 'buy' | 'rent' | 'short_term';

export interface SavedAreaLink {
  id: string;
  title: string;
  url: string;
  hostname: string;
  purpose: LinkPurpose;
  area: string;
  city: string;
  country: string;
  note?: string;
  createdAt: string;
}

export interface SavedLinkDraft {
  title: string;
  url: string;
  purpose: LinkPurpose;
  area: string;
  city: string;
  country: string;
  note?: string;
}

export interface AreaGroup {
  key: string;
  label: string;
  city: string;
  country: string;
  area: string;
  links: SavedAreaLink[];
}
