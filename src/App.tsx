import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  Link2,
  Lock,
  LogOut,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { LinkModal } from './components/LinkModal';
import { useAreaLinksStore } from './hooks/useAreaLinksStore';
import type { LinkPurpose, SavedAreaLink } from './types/areaLinks';
import {
  filterSavedLinks,
  getPurposeBadgeClass,
  getPurposeLabel,
  groupLinksByArea,
} from './utils/areaLinks';

export default function App() {
  const {
    user,
    authReady,
    authBusy,
    isOwner,
    links,
    loadingLinks,
    toast,
    signInOwner,
    signOutOwner,
    addLink,
    updateLink,
    deleteLink,
    clearAllLinks,
    showToast,
  } = useAreaLinksStore();

  const [savedSearch, setSavedSearch] = useState('');
  const [savedPurpose, setSavedPurpose] = useState<'all' | LinkPurpose>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingLink, setEditingLink] = useState<SavedAreaLink | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredSavedLinks = useMemo(
    () => filterSavedLinks(links, savedSearch, savedPurpose),
    [links, savedSearch, savedPurpose]
  );

  const groupedSavedLinks = useMemo(
    () => groupLinksByArea(filteredSavedLinks),
    [filteredSavedLinks]
  );

  const handleCopy = async (id: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      showToast('Link copied to clipboard.');
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    } catch {
      showToast('Could not copy automatically.');
    }
  };

  const openAddModal = () => {
    if (!isOwner) return;
    setEditingLink(null);
    setModalOpen(true);
  };

  const openEditModal = (link: SavedAreaLink) => {
    if (!isOwner) return;
    setEditingLink(link);
    setModalOpen(true);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAFA] text-[#111315]">
      {/* Minimal Header */}
      <header className="sticky top-0 z-30 border-b border-[#E4E4E7] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <img
              src="/assets/stay-direct-logo.png"
              alt="Stay Direct"
              className="h-9 w-auto object-contain sm:h-10"
            />
          </div>

          <div className="flex items-center gap-2.5">
            {authReady && isOwner && (
              <>
                <span className="hidden font-mono text-xs text-[#71717A] tabular-nums sm:inline">
                  {links.length} {links.length === 1 ? 'link' : 'links'}
                </span>
                <button
                  type="button"
                  onClick={signOutOwner}
                  disabled={authBusy}
                  className="inline-flex items-center gap-1.5 rounded-sm border border-[#E4E4E7] bg-white px-3 py-2 text-xs font-medium text-[#52525B] transition-colors hover:border-[#111315] hover:text-[#111315] disabled:opacity-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Sign out</span>
                </button>
                <button
                  type="button"
                  onClick={openAddModal}
                  className="inline-flex items-center gap-1.5 rounded-sm bg-[#111315] px-3.5 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add link
                </button>
              </>
            )}

            {authReady && user && !isOwner && (
              <>
                <span className="hidden text-xs font-medium text-[#71717A] sm:inline">
                  View only
                </span>
                <button
                  type="button"
                  onClick={signOutOwner}
                  disabled={authBusy}
                  className="inline-flex items-center gap-1.5 rounded-sm border border-[#E4E4E7] bg-white px-3 py-2 text-xs font-medium text-[#52525B] transition-colors hover:border-[#111315] hover:text-[#111315] disabled:opacity-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </>
            )}

            {authReady && !user && (
              <button
                type="button"
                onClick={signInOwner}
                disabled={authBusy}
                className="inline-flex items-center gap-1.5 rounded-sm border border-[#E4E4E7] bg-white px-3 py-2 text-xs font-medium text-[#52525B] transition-colors hover:border-[#111315] hover:text-[#111315] disabled:opacity-50"
              >
                <Lock className="h-3.5 w-3.5" />
                {authBusy ? 'Signing in...' : 'Owner sign in'}
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <section aria-labelledby="directory-heading">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="text-xs font-medium text-[#71717A]">
                {isOwner ? 'Owner mode · You can add & manage links' : 'Curated directory · Links by area'}
              </p>
              <h1
                id="directory-heading"
                className="mt-2 font-display text-4xl font-medium leading-[1.08] tracking-tight text-[#111315] sm:text-5xl"
              >
                Direct links by area.
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#52525B] sm:text-[15px]">
                Direct links published exclusively by the owner of Stay Direct, organized by
                neighborhood, city, and country.
              </p>
            </div>

            {links.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#A1A1AA]" />
                  <input
                    type="text"
                    value={savedSearch}
                    onChange={(e) => setSavedSearch(e.target.value)}
                    placeholder="Filter by area, title, or site..."
                    aria-label="Filter links"
                    className="w-52 rounded-sm border border-[#E4E4E7] bg-white py-2 pl-8 pr-3 text-xs text-[#111315] placeholder:text-[#A1A1AA] focus:border-[#111315] focus:outline-none sm:w-60"
                  />
                </div>

                <div
                  className="flex items-center gap-1"
                  role="tablist"
                  aria-label="Filter links by category"
                >
                  {(
                    [
                      ['all', 'All'],
                      ['buy', 'Buy'],
                      ['rent', 'Rent'],
                      ['short_term', 'Short-term'],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      role="tab"
                      aria-selected={savedPurpose === value}
                      onClick={() => setSavedPurpose(value)}
                      className={`rounded-sm px-2.5 py-2 text-xs font-semibold transition-colors ${
                        savedPurpose === value
                          ? 'bg-[#111315] text-white'
                          : 'border border-[#E4E4E7] bg-white text-[#52525B] hover:border-[#111315] hover:text-[#111315]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Non-owner signed-in notice */}
          {authReady && user && !isOwner && (
            <div className="mt-6 border border-[#E4E4E7] bg-white px-4 py-3 text-xs text-[#52525B]">
              You are viewing Stay Direct in read-only mode. Only the site owner can add, edit, or
              delete links.
            </div>
          )}

          {loadingLinks ? (
            <div className="mt-10 border border-[#E4E4E7] bg-white px-6 py-16 text-center">
              <p className="text-sm text-[#71717A]">Loading links...</p>
            </div>
          ) : links.length === 0 ? (
            <div className="mt-10 flex flex-col items-center justify-center border border-dashed border-[#D4D4D8] bg-white px-6 py-20 text-center">
              <Link2 className="h-7 w-7 text-[#A1A1AA]" />
              <h2 className="mt-3 font-display text-2xl font-medium text-[#111315]">
                {isOwner ? 'No links published yet' : 'No links available yet'}
              </h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-[#71717A]">
                {isOwner
                  ? 'Add your first link manually. Everyone visiting Stay Direct will be able to open it, while only you can manage the list.'
                  : 'Stay Direct does not invent or auto-generate listings. Links published by the owner will appear here.'}
              </p>
              {isOwner && (
                <button
                  type="button"
                  onClick={openAddModal}
                  className="mt-6 inline-flex items-center gap-1.5 rounded-sm bg-[#111315] px-4 py-2.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add your first link
                </button>
              )}
            </div>
          ) : groupedSavedLinks.length === 0 ? (
            <div className="mt-10 border border-[#E4E4E7] bg-white px-6 py-14 text-center">
              <p className="text-sm text-[#52525B]">No links match your current filter.</p>
              <button
                type="button"
                onClick={() => {
                  setSavedSearch('');
                  setSavedPurpose('all');
                }}
                className="mt-3 text-xs font-semibold text-[#111315] underline underline-offset-4"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="mt-10 space-y-6">
              {groupedSavedLinks.map((group) => (
                <div key={group.key} className="border border-[#E4E4E7] bg-white">
                  <div className="flex items-center justify-between border-b border-[#E4E4E7] px-5 py-3">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-[#71717A]" />
                      <h2 className="text-sm font-semibold text-[#111315]">{group.label}</h2>
                    </div>
                    <span className="font-mono text-xs text-[#71717A] tabular-nums">
                      {group.links.length}
                    </span>
                  </div>

                  <ul className="divide-y divide-[#F4F4F5]">
                    {group.links.map((link) => (
                      <li
                        key={link.id}
                        className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <a
                              href={link.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-sm font-semibold text-[#111315] hover:underline"
                            >
                              {link.title}
                              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#71717A]" />
                            </a>
                            <span
                              className={`text-[11px] font-semibold uppercase tracking-wide ${getPurposeBadgeClass(
                                link.purpose
                              )}`}
                            >
                              {getPurposeLabel(link.purpose)}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate font-mono text-[11px] text-[#71717A]">
                            {link.hostname}
                            {link.note ? ` · ${link.note}` : ''}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleCopy(link.id, link.url)}
                            aria-label={`Copy ${link.title}`}
                            className="rounded-sm border border-[#E4E4E7] bg-white p-1.5 text-[#52525B] transition-colors hover:border-[#111315] hover:text-[#111315]"
                          >
                            {copiedId === link.id ? (
                              <Check className="h-3.5 w-3.5 text-[#155E4B]" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>

                          {isOwner && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditModal(link)}
                                aria-label={`Edit ${link.title}`}
                                className="rounded-sm border border-[#E4E4E7] bg-white p-1.5 text-[#52525B] transition-colors hover:border-[#111315] hover:text-[#111315]"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>

                              {confirmDeleteId === link.id ? (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      void deleteLink(link.id);
                                      setConfirmDeleteId(null);
                                    }}
                                    className="rounded-sm bg-red-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-red-700"
                                  >
                                    Delete
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="rounded-sm border border-[#E4E4E7] bg-white px-2 py-1 text-[11px] font-medium text-[#52525B]"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(link.id)}
                                  aria-label={`Delete ${link.title}`}
                                  className="rounded-sm border border-[#E4E4E7] bg-white p-1.5 text-[#52525B] transition-colors hover:border-red-300 hover:text-red-600"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </>
                          )}

                          <a
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ml-1 inline-flex items-center gap-1 rounded-sm bg-[#111315] px-3 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                          >
                            Open
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-[#E4E4E7] bg-white">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-5 text-xs text-[#71717A] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <img
              src="/assets/stay-direct-logo.png"
              alt="Stay Direct"
              className="h-6 w-auto object-contain"
            />
            <span aria-hidden="true">·</span>
            <span>Curated area links</span>
          </div>

          {isOwner && links.length > 0 && (
            <div className="flex items-center gap-2">
              {confirmClearAll ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      void clearAllLinks();
                      setConfirmClearAll(false);
                    }}
                    className="font-semibold text-red-600 hover:underline"
                  >
                    Confirm clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    className="text-[#52525B] hover:text-[#111315]"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(true)}
                  className="transition-colors hover:text-[#111315]"
                >
                  Clear all links
                </button>
              )}
            </div>
          )}
        </div>
      </footer>

      {/* Owner-only Add / Edit Link Modal */}
      {isOwner && (
        <LinkModal
          isOpen={modalOpen}
          editingLink={editingLink}
          onClose={() => setModalOpen(false)}
          onSubmit={(draft) =>
            editingLink ? updateLink(editingLink.id, draft) : addLink(draft)
          }
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-sm bg-[#111315] px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
