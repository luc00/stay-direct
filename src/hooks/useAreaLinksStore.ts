import { useCallback, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isVerifiedOwner,
} from '../firebase';
import type { LinkPurpose, SavedAreaLink, SavedLinkDraft } from '../types/areaLinks';
import { validateSavedLinkInput } from '../utils/areaLinks';

const COLLECTION_PATH = 'areaLinks';

interface FirestoreAreaLinkDoc {
  title: string;
  url: string;
  hostname: string;
  purpose: LinkPurpose;
  area: string;
  city: string;
  country: string;
  note?: string;
  ownerId: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

function toIsoString(ts?: Timestamp | null): string {
  if (!ts) return new Date(0).toISOString();
  try {
    return ts.toDate().toISOString();
  } catch {
    return new Date(0).toISOString();
  }
}

export function useAreaLinksStore() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [links, setLinks] = useState<SavedAreaLink[]>([]);
  const [loadingLinks, setLoadingLinks] = useState(true);
  const [authBusy, setAuthBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const isOwner = isVerifiedOwner(user);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3000);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Subscribe to the publicly readable catalog once auth readiness is known
  useEffect(() => {
    if (!authReady) return;
    setLoadingLinks(true);

    const catalogQuery = query(
      collection(db, COLLECTION_PATH),
      where('purpose', 'in', ['buy', 'rent', 'short_term']),
      limit(200)
    );

    const unsubscribe = onSnapshot(
      catalogQuery,
      (snapshot) => {
        const loaded: SavedAreaLink[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data() as FirestoreAreaLinkDoc;
          return {
            id: docSnap.id,
            title: data.title,
            url: data.url,
            hostname: data.hostname,
            purpose: data.purpose,
            area: data.area,
            city: data.city,
            country: data.country,
            note: data.note || undefined,
            createdAt: toIsoString(data.createdAt),
          };
        });
        // Sort newest first client-side to avoid requiring composite index setup
        loaded.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        setLinks(loaded);
        setLoadingLinks(false);
      },
      (error) => {
        setLoadingLinks(false);
        handleFirestoreError(error, OperationType.LIST, COLLECTION_PATH);
      }
    );

    return unsubscribe;
  }, [authReady]);

  const signInOwner = useCallback(async () => {
    setAuthBusy(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (isVerifiedOwner(result.user)) {
        showToast('Signed in as owner.');
      } else {
        showToast('Read-only mode: only the owner can edit links.');
      }
    } catch (error) {
      const code =
        error && typeof error === 'object' && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      showToast('Sign-in failed. Please try again.');
    } finally {
      setAuthBusy(false);
    }
  }, [showToast]);

  const signOutOwner = useCallback(async () => {
    setAuthBusy(true);
    try {
      await signOut(auth);
      showToast('Signed out.');
    } catch {
      showToast('Could not sign out.');
    } finally {
      setAuthBusy(false);
    }
  }, [showToast]);

  const addLink = useCallback(
    async (
      draft: SavedLinkDraft
    ): Promise<{ ok: true } | { ok: false; error: string }> => {
      if (!isOwner || !user) {
        return { ok: false, error: 'Only the verified site owner can add links.' };
      }
      const check = validateSavedLinkInput(draft);
      if (!check.valid) {
        return { ok: false, error: check.error };
      }

      const newDocRef = doc(collection(db, COLLECTION_PATH));
      const trimmedNote = draft.note?.trim();
      const payload: Record<string, unknown> = {
        title: draft.title.trim(),
        url: check.normalizedUrl,
        hostname: check.hostname,
        purpose: draft.purpose,
        area: draft.area.trim(),
        city: draft.city.trim(),
        country: draft.country.trim(),
        ownerId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (trimmedNote) {
        payload.note = trimmedNote;
      }

      try {
        await setDoc(newDocRef, payload);
        showToast(`Published "${draft.title.trim()}".`);
        return { ok: true };
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `${COLLECTION_PATH}/${newDocRef.id}`);
      }
    },
    [isOwner, user, showToast]
  );

  const updateLink = useCallback(
    async (
      id: string,
      draft: SavedLinkDraft
    ): Promise<{ ok: true } | { ok: false; error: string }> => {
      if (!isOwner || !user) {
        return { ok: false, error: 'Only the verified site owner can edit links.' };
      }
      const check = validateSavedLinkInput(draft);
      if (!check.valid) {
        return { ok: false, error: check.error };
      }

      const docRef = doc(db, COLLECTION_PATH, id);
      const trimmedNote = draft.note?.trim();
      const payload: Record<string, unknown> = {
        title: draft.title.trim(),
        url: check.normalizedUrl,
        hostname: check.hostname,
        purpose: draft.purpose,
        area: draft.area.trim(),
        city: draft.city.trim(),
        country: draft.country.trim(),
        note: trimmedNote ? trimmedNote : deleteField(),
        updatedAt: serverTimestamp(),
      };

      try {
        await updateDoc(docRef, payload);
        showToast(`Updated "${draft.title.trim()}".`);
        return { ok: true };
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `${COLLECTION_PATH}/${id}`);
      }
    },
    [isOwner, user, showToast]
  );

  const deleteLink = useCallback(
    async (id: string) => {
      if (!isOwner || !user) {
        showToast('Only the verified site owner can delete links.');
        return;
      }
      try {
        await deleteDoc(doc(db, COLLECTION_PATH, id));
        showToast('Link removed.');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `${COLLECTION_PATH}/${id}`);
      }
    },
    [isOwner, user, showToast]
  );

  const clearAllLinks = useCallback(async () => {
    if (!isOwner || !user) {
      showToast('Only the verified site owner can clear links.');
      return;
    }
    if (links.length === 0) return;
    try {
      const batch = writeBatch(db);
      for (const item of links) {
        batch.delete(doc(db, COLLECTION_PATH, item.id));
      }
      await batch.commit();
      showToast('All links removed.');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, COLLECTION_PATH);
    }
  }, [isOwner, user, links, showToast]);

  return {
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
  };
}
