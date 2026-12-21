import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { LinkPurpose, SavedAreaLink, SavedLinkDraft } from '../types/areaLinks';
import { AREA_LINK_LIMITS } from '../utils/areaLinks';

interface LinkModalProps {
  isOpen: boolean;
  editingLink: SavedAreaLink | null;
  defaultArea?: string;
  defaultCity?: string;
  defaultCountry?: string;
  onClose: () => void;
  onSubmit: (
    draft: SavedLinkDraft
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
}

export function LinkModal({
  isOpen,
  editingLink,
  defaultArea = '',
  defaultCity = '',
  defaultCountry = '',
  onClose,
  onSubmit,
}: LinkModalProps) {
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [purpose, setPurpose] = useState<LinkPurpose>('buy');
  const [area, setArea] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setSaving(false);
    if (editingLink) {
      setTitle(editingLink.title);
      setUrl(editingLink.url);
      setPurpose(editingLink.purpose);
      setArea(editingLink.area);
      setCity(editingLink.city);
      setCountry(editingLink.country);
      setNote(editingLink.note ?? '');
    } else {
      setTitle('');
      setUrl('');
      setPurpose('buy');
      setArea(defaultArea);
      setCity(defaultCity);
      setCountry(defaultCountry);
      setNote('');
    }
  }, [isOpen, editingLink, defaultArea, defaultCity, defaultCountry]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, saving, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await onSubmit({ title, url, purpose, area, city, country, note });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onClose();
    } catch {
      setError('Could not save link. Please verify you are signed in as the owner.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="link-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="w-full max-w-lg border border-[#E4E4E7] bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-[#E4E4E7] px-6 py-5">
          <div>
            <p className="text-xs font-medium text-[#71717A]">
              {editingLink ? 'Edit published link' : 'Publish a link'}
            </p>
            <h2
              id="link-modal-title"
              className="mt-1 font-display text-2xl font-medium text-[#111315]"
            >
              {editingLink ? 'Update area link' : 'Add area link'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close link dialog"
            className="rounded-sm p-1.5 text-[#71717A] transition-colors hover:bg-[#F4F4F5] hover:text-[#111315] disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          {error && (
            <div className="border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="lm-title" className="block text-xs font-medium text-[#52525B]">
              Title *
            </label>
            <input
              id="lm-title"
              type="text"
              maxLength={AREA_LINK_LIMITS.titleMax}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Idealista — Alfama apartments for sale"
              className="mt-1.5 w-full rounded-sm border border-[#E4E4E7] bg-white px-3 py-2 text-sm text-[#111315] placeholder:text-[#A1A1AA] focus:border-[#111315] focus:outline-none"
              autoFocus
            />
          </div>

          <div>
            <label htmlFor="lm-url" className="block text-xs font-medium text-[#52525B]">
              URL *
            </label>
            <input
              id="lm-url"
              type="text"
              maxLength={AREA_LINK_LIMITS.urlMax}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              className="mt-1.5 w-full rounded-sm border border-[#E4E4E7] bg-white px-3 py-2 font-mono text-xs text-[#111315] placeholder:text-[#A1A1AA] focus:border-[#111315] focus:outline-none"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-[#52525B]">Category</span>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              {(
                [
                  ['buy', 'Buy'],
                  ['rent', 'Rent'],
                  ['short_term', 'Short-term'],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setPurpose(value)}
                  className={`rounded-sm border px-3 py-2 text-xs font-semibold transition-colors ${
                    purpose === value
                      ? 'border-[#111315] bg-[#111315] text-white'
                      : 'border-[#E4E4E7] bg-white text-[#52525B] hover:border-[#111315] hover:text-[#111315]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="lm-area" className="block text-xs font-medium text-[#52525B]">
                Area / Neighborhood
              </label>
              <input
                id="lm-area"
                type="text"
                maxLength={AREA_LINK_LIMITS.areaMax}
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="e.g. Alfama"
                className="mt-1.5 w-full rounded-sm border border-[#E4E4E7] bg-white px-3 py-2 text-sm text-[#111315] placeholder:text-[#A1A1AA] focus:border-[#111315] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="lm-city" className="block text-xs font-medium text-[#52525B]">
                City *
              </label>
              <input
                id="lm-city"
                type="text"
                maxLength={AREA_LINK_LIMITS.cityMax}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Lisbon"
                className="mt-1.5 w-full rounded-sm border border-[#E4E4E7] bg-white px-3 py-2 text-sm text-[#111315] placeholder:text-[#A1A1AA] focus:border-[#111315] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="lm-country" className="block text-xs font-medium text-[#52525B]">
                Country
              </label>
              <input
                id="lm-country"
                type="text"
                maxLength={AREA_LINK_LIMITS.countryMax}
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="e.g. Portugal"
                className="mt-1.5 w-full rounded-sm border border-[#E4E4E7] bg-white px-3 py-2 text-sm text-[#111315] placeholder:text-[#A1A1AA] focus:border-[#111315] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="lm-note" className="block text-xs font-medium text-[#52525B]">
              Note (optional)
            </label>
            <input
              id="lm-note"
              type="text"
              maxLength={AREA_LINK_LIMITS.noteMax}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. 2-bed terrace, max €2,000/mo"
              className="mt-1.5 w-full rounded-sm border border-[#E4E4E7] bg-white px-3 py-2 text-sm text-[#111315] placeholder:text-[#A1A1AA] focus:border-[#111315] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-[#F4F4F5] pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-sm border border-[#E4E4E7] bg-white px-4 py-2 text-xs font-semibold text-[#52525B] transition-colors hover:border-[#111315] hover:text-[#111315] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-sm bg-[#111315] px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingLink ? 'Save changes' : 'Publish link'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
