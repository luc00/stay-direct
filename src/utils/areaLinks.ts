import type {
  AreaGroup,
  LinkPurpose,
  SavedAreaLink,
  SavedLinkDraft,
} from '../types/areaLinks';

// Synchronized verbatim with firebase-blueprint.json and firestore.rules
export const AREA_LINK_LIMITS = {
  titleMin: 1,
  titleMax: 140,
  urlMin: 8,
  urlMax: 2048,
  urlPattern: /^https?:\/\/.+/,
  hostnameMin: 3,
  hostnameMax: 255,
  areaMax: 100,
  cityMax: 100,
  countryMax: 100,
  noteMax: 280,
} as const;

export function normalizeSafeUrl(
  raw: string
): { ok: true; url: string; hostname: string } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: 'Please enter a valid URL.' };
  }

  // Block dangerous schemes explicitly before prepending https://
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) && !/^https?:\/\//i.test(trimmed)) {
    return { ok: false, error: 'Only http:// and https:// links are allowed.' };
  }

  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return { ok: false, error: 'The URL format is not valid.' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, error: 'Only http:// and https:// links are allowed.' };
  }

  if (!parsed.hostname || !parsed.hostname.includes('.')) {
    return { ok: false, error: 'Please include a complete domain (e.g. idealista.com).' };
  }

  const normalized = parsed.toString();
  const hostname = parsed.hostname.replace(/^www\./i, '');

  if (normalized.length < AREA_LINK_LIMITS.urlMin || normalized.length > AREA_LINK_LIMITS.urlMax) {
    return { ok: false, error: `URL must be at most ${AREA_LINK_LIMITS.urlMax} characters.` };
  }
  if (!AREA_LINK_LIMITS.urlPattern.test(normalized)) {
    return { ok: false, error: 'Only http:// and https:// links are allowed.' };
  }
  if (
    hostname.length < AREA_LINK_LIMITS.hostnameMin ||
    hostname.length > AREA_LINK_LIMITS.hostnameMax
  ) {
    return { ok: false, error: 'The URL domain is invalid.' };
  }

  return {
    ok: true,
    url: normalized,
    hostname,
  };
}

export function extractHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./i, '');
  } catch {
    return url;
  }
}

export function formatAreaLabel(area: string, city: string, country: string): string {
  const parts = [area.trim(), city.trim(), country.trim()].filter(Boolean);
  return parts.join(', ');
}

export function getPurposeLabel(purpose: LinkPurpose): string {
  switch (purpose) {
    case 'buy':
      return 'Buy';
    case 'rent':
      return 'Rent';
    case 'short_term':
      return 'Short-term';
  }
}

export function getPurposeBadgeClass(purpose: LinkPurpose): string {
  switch (purpose) {
    case 'buy':
      return 'text-[#111315]';
    case 'rent':
      return 'text-[#155E4B]';
    case 'short_term':
      return 'text-[#9A3412]';
  }
}

export function validateSavedLinkInput(
  draft: SavedLinkDraft
): { valid: true; normalizedUrl: string; hostname: string } | { valid: false; error: string } {
  const title = draft.title.trim();
  if (!title) {
    return { valid: false, error: 'Enter a link title.' };
  }
  if (title.length > AREA_LINK_LIMITS.titleMax) {
    return { valid: false, error: `Title must be at most ${AREA_LINK_LIMITS.titleMax} characters.` };
  }

  const urlCheck = normalizeSafeUrl(draft.url);
  if (!urlCheck.ok) {
    return { valid: false, error: urlCheck.error };
  }

  const area = draft.area.trim();
  const city = draft.city.trim();
  const country = draft.country.trim();
  const note = draft.note?.trim() ?? '';

  if (!city && !area) {
    return { valid: false, error: 'Enter at least an area or city name.' };
  }
  if (area.length > AREA_LINK_LIMITS.areaMax) {
    return { valid: false, error: `Area must be at most ${AREA_LINK_LIMITS.areaMax} characters.` };
  }
  if (city.length > AREA_LINK_LIMITS.cityMax) {
    return { valid: false, error: `City must be at most ${AREA_LINK_LIMITS.cityMax} characters.` };
  }
  if (country.length > AREA_LINK_LIMITS.countryMax) {
    return {
      valid: false,
      error: `Country must be at most ${AREA_LINK_LIMITS.countryMax} characters.`,
    };
  }
  if (note.length > AREA_LINK_LIMITS.noteMax) {
    return { valid: false, error: `Note must be at most ${AREA_LINK_LIMITS.noteMax} characters.` };
  }

  return {
    valid: true,
    normalizedUrl: urlCheck.url,
    hostname: urlCheck.hostname,
  };
}

export function buildSavedLink(
  draft: SavedLinkDraft,
  normalizedUrl: string,
  hostname: string,
  nowISO: string,
  existingId?: string
): SavedAreaLink {
  const safeId =
    existingId ??
    `lnk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  return {
    id: safeId,
    title: draft.title.trim(),
    url: normalizedUrl,
    hostname,
    purpose: draft.purpose,
    area: draft.area.trim(),
    city: draft.city.trim(),
    country: draft.country.trim(),
    note: draft.note?.trim() || undefined,
    createdAt: nowISO,
  };
}

export function filterSavedLinks(
  links: SavedAreaLink[],
  query: string,
  purpose: 'all' | LinkPurpose
): SavedAreaLink[] {
  const q = query.trim().toLowerCase();
  return links.filter((link) => {
    if (purpose !== 'all' && link.purpose !== purpose) return false;
    if (!q) return true;
    return (
      link.title.toLowerCase().includes(q) ||
      link.hostname.toLowerCase().includes(q) ||
      link.area.toLowerCase().includes(q) ||
      link.city.toLowerCase().includes(q) ||
      link.country.toLowerCase().includes(q) ||
      (link.note?.toLowerCase().includes(q) ?? false)
    );
  });
}

export function groupLinksByArea(links: SavedAreaLink[]): AreaGroup[] {
  const map = new Map<string, AreaGroup>();
  for (const link of links) {
    const label = formatAreaLabel(link.area, link.city, link.country) || 'General';
    const key = label.toLowerCase();
    const existing = map.get(key);
    if (existing) {
      existing.links.push(link);
    } else {
      map.set(key, {
        key,
        label,
        area: link.area,
        city: link.city,
        country: link.country,
        links: [link],
      });
    }
  }
  return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label));
}
