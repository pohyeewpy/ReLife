import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

import type { ItemAnalysisResult } from '@/services/gemini-analyser';

export type AccountType = 'user' | 'organisation';

export interface AuthUser {
  name: string;
  email: string;
  accountType: AccountType;
}

export type ItemCategory =
  | 'Furniture'
  | 'Electronics'
  | 'Clothing'
  | 'Books'
  | 'Sports & Outdoors'
  | 'Other';

export type ItemCondition = 'Like New' | 'Good' | 'Fair';

export type ItemIntent = 'Reuse' | 'Repair' | 'Donate' | 'Recycle';

export interface ReLifeItem {
  id: string;
  title: string;
  category: ItemCategory;
  condition: ItemCondition;
  intent: ItemIntent;
  location: string;
  clearByDeadline?: string;
  description: string;
  photoUri?: string;
  publisherName: string;
  publisherEmail: string;
  status: 'available' | 'claimed';
  createdAt: string;
}

export interface ReLifeRequest {
  id: string;
  itemId: string;
  itemTitle: string;
  requesterName: string;
  requesterType: AccountType;
  message: string;
  status: 'pending' | 'approved' | 'declined';
  createdAt: string;
}

export interface SavedHistoryEntry {
  id: string;
  title: string;
  category: ItemCategory;
  condition: ItemCondition;
  intent: ItemIntent;
  location: string;
  clearByDeadline?: string;
  description: string;
  photoUri?: string;
  photoBase64?: string;
  photoMimeType?: string;
  report?: ItemAnalysisResult | null;
  step: 'report' | 'form';
  savedMode: 'auto' | 'manual';
  updatedAt: string;
}

interface SaveHistoryInput {
  id?: string;
  title: string;
  category: ItemCategory;
  condition: ItemCondition;
  intent: ItemIntent;
  location: string;
  clearByDeadline?: string;
  description: string;
  photoUri?: string;
  photoBase64?: string;
  photoMimeType?: string;
  report?: ItemAnalysisResult | null;
  step: 'report' | 'form';
  savedMode: 'auto' | 'manual';
}

interface AddItemInput {
  title: string;
  category: ItemCategory;
  condition: ItemCondition;
  intent: ItemIntent;
  location: string;
  clearByDeadline?: string;
  description: string;
  photoUri?: string;
}

interface SignInInput {
  name?: string;
  email: string;
  accountType: AccountType;
}

export interface AuthPromptOptions {
  defaultAccountType?: AccountType;
  reason?: string;
  onSuccess?: (user: AuthUser) => void;
}

interface ReLifeContextValue {
  currentUser: AuthUser | null;
  accountType: AccountType;
  userName: string;
  authModalVisible: boolean;
  authModalDefaultType: AccountType;
  authModalReason: string | null;
  openAuthModal: (options?: AuthPromptOptions) => void;
  closeAuthModal: () => void;
  signIn: (input: SignInInput) => AuthUser;
  signOut: () => void;
  setAccountType: (type: AccountType) => void;
  items: ReLifeItem[];
  requests: ReLifeRequest[];
  savedHistory: SavedHistoryEntry[];
  autoSaveEnabled: boolean;
  setAutoSaveEnabled: (enabled: boolean) => void;
  upsertSavedHistory: (input: SaveHistoryInput) => SavedHistoryEntry;
  deleteSavedHistory: (id: string) => void;
  selectedIntent: ItemIntent;
  setSelectedIntent: (intent: ItemIntent) => void;
  addItem: (input: AddItemInput) => ReLifeItem;
  updateItem: (id: string, input: AddItemInput) => void;
  deleteItem: (id: string) => void;
  createRequest: (itemId: string, message: string, requesterOverride?: AuthUser) => boolean;
  updateRequestStatus: (requestId: string, status: 'approved' | 'declined') => void;
}

const INITIAL_ITEMS: ReLifeItem[] = [
  {
    id: 'item-1',
    title: 'Wooden Study Desk',
    category: 'Furniture',
    condition: 'Good',
    intent: 'Donate',
    location: 'Toa Payoh Central, Singapore 310177',
    clearByDeadline: '12 Dec 2026',
    description: 'Sturdy oak desk, minor scratches on the surface. Great for students or study corners.',
    publisherName: 'Alex Tan',
    publisherEmail: 'alex@example.com',
    status: 'available',
    createdAt: '2026-12-01T09:00:00.000Z',
  },
  {
    id: 'item-2',
    title: "Children's Bicycle (20-inch)",
    category: 'Sports & Outdoors',
    condition: 'Like New',
    intent: 'Donate',
    location: 'Tampines Walk, Singapore 528523',
    clearByDeadline: '15 Dec 2026',
    description: 'Outgrown by my kid. Brakes and tires recently checked.',
    publisherName: 'Alex Tan',
    publisherEmail: 'alex@example.com',
    status: 'available',
    createdAt: '2026-12-03T14:30:00.000Z',
  },
];

const INITIAL_REQUESTS: ReLifeRequest[] = [];

const ReLifeContext = createContext<ReLifeContextValue | null>(null);

export function ReLifeProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [accountType, setAccountTypeState] = useState<AccountType>('user');
  const [items, setItems] = useState<ReLifeItem[]>(INITIAL_ITEMS);
  const [requests, setRequests] = useState<ReLifeRequest[]>(INITIAL_REQUESTS);
  const [savedHistory, setSavedHistory] = useState<SavedHistoryEntry[]>([]);
  const [autoSaveEnabled, setAutoSaveEnabled] = useState(true);
  const [selectedIntent, setSelectedIntent] = useState<ItemIntent>('Reuse');

  const [authModalVisible, setAuthModalVisible] = useState(false);
  const [authModalDefaultType, setAuthModalDefaultType] = useState<AccountType>('user');
  const [authModalReason, setAuthModalReason] = useState<string | null>(null);
  const onAuthSuccessRef = useRef<((user: AuthUser) => void) | undefined>(undefined);

  const userName = currentUser?.name ?? 'Guest';

  const openAuthModal = useCallback((options?: AuthPromptOptions) => {
    setAuthModalDefaultType(options?.defaultAccountType ?? 'user');
    setAuthModalReason(options?.reason ?? null);
    onAuthSuccessRef.current = options?.onSuccess;
    setAuthModalVisible(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalVisible(false);
    onAuthSuccessRef.current = undefined;
  }, []);

  const signIn = useCallback((input: SignInInput): AuthUser => {
    const cleanEmail = input.email.trim().toLowerCase();
    const fallbackName = cleanEmail.split('@')[0] || 'ReLife Member';
    const cleanName = (input.name ?? '').trim() || fallbackName;
    const nextUser: AuthUser = {
      name: cleanName,
      email: cleanEmail,
      accountType: input.accountType,
    };

    setCurrentUser(nextUser);
    setAccountTypeState(input.accountType);
    setAuthModalVisible(false);

    const callback = onAuthSuccessRef.current;
    onAuthSuccessRef.current = undefined;
    if (callback) {
      callback(nextUser);
    }

    return nextUser;
  }, []);

  const signOut = useCallback(() => {
    setCurrentUser(null);
  }, []);

  const setAccountType = useCallback((nextType: AccountType) => {
    setAccountTypeState(nextType);
    setCurrentUser((prev) => (prev ? { ...prev, accountType: nextType } : prev));
  }, []);

  const addItem = useCallback(
    (input: AddItemInput): ReLifeItem => {
      const newItem: ReLifeItem = {
        id: `item-${Date.now()}`,
        title: input.title.trim(),
        category: input.category,
        condition: input.condition,
        intent: 'Donate',
        location: input.location.trim(),
        clearByDeadline: input.clearByDeadline?.trim() || undefined,
        description: input.description.trim(),
        photoUri: input.photoUri,
        publisherName: currentUser?.name ?? 'ReLife Member',
        publisherEmail: currentUser?.email ?? 'guest@relife.local',
        status: 'available',
        createdAt: new Date().toISOString(),
      };
      setItems((prev) => [newItem, ...prev]);
      return newItem;
    },
    [currentUser]
  );

  const updateItem = useCallback((id: string, input: AddItemInput) => {
    const cleanTitle = input.title.trim();
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              title: cleanTitle,
              category: input.category,
              condition: input.condition,
              intent: input.intent,
              location: input.location.trim(),
              clearByDeadline: input.clearByDeadline?.trim() || undefined,
              description: input.description.trim(),
              photoUri: input.photoUri ?? item.photoUri,
            }
          : item
      )
    );
    setRequests((prev) =>
      prev.map((req) => (req.itemId === id ? { ...req, itemTitle: cleanTitle } : req))
    );
  }, []);

  const deleteItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
    setRequests((prev) => prev.filter((req) => req.itemId !== id));
  }, []);

  const createRequest = useCallback(
    (itemId: string, message: string, requesterOverride?: AuthUser): boolean => {
      const actor = requesterOverride ?? currentUser;
      if (!actor) {
        return false;
      }

      const item = items.find((i) => i.id === itemId);
      if (!item || item.status !== 'available') {
        return false;
      }

      if (item.publisherEmail === actor.email) {
        return false;
      }

      const newRequest: ReLifeRequest = {
        id: `req-${Date.now()}`,
        itemId,
        itemTitle: item.title,
        requesterName: actor.name,
        requesterType: actor.accountType,
        message: message.trim(),
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      setRequests((prev) => [newRequest, ...prev]);
      return true;
    },
    [items, currentUser]
  );

  const updateRequestStatus = useCallback(
    (requestId: string, status: 'approved' | 'declined') => {
      const target = requests.find((r) => r.id === requestId);
      if (!target) return;

      setRequests((prev) =>
        prev.map((r) => (r.id === requestId ? { ...r, status } : r))
      );

      if (status === 'approved') {
        setItems((prev) =>
          prev.map((i) => (i.id === target.itemId ? { ...i, status: 'claimed' } : i))
        );
      }
    },
    [requests]
  );

  const upsertSavedHistory = useCallback((input: SaveHistoryInput): SavedHistoryEntry => {
    const entryId = input.id || `draft-${Date.now()}`;
    const entry: SavedHistoryEntry = {
      id: entryId,
      title: input.title.trim() || 'Untitled Item',
      category: input.category,
      condition: input.condition,
      intent: input.intent,
      location: input.location,
      clearByDeadline: input.clearByDeadline,
      description: input.description,
      photoUri: input.photoUri,
      photoBase64: input.photoBase64,
      photoMimeType: input.photoMimeType,
      report: input.report ?? null,
      step: input.step,
      savedMode: input.savedMode,
      updatedAt: new Date().toISOString(),
    };

    setSavedHistory((prev) => {
      const exists = prev.some((item) => item.id === entryId);
      if (exists) {
        return [entry, ...prev.filter((item) => item.id !== entryId)];
      }
      return [entry, ...prev];
    });

    return entry;
  }, []);

  const deleteSavedHistory = useCallback((id: string) => {
    setSavedHistory((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const value = useMemo(
    () => ({
      currentUser,
      accountType,
      userName,
      authModalVisible,
      authModalDefaultType,
      authModalReason,
      openAuthModal,
      closeAuthModal,
      signIn,
      signOut,
      setAccountType,
      items,
      requests,
      savedHistory,
      autoSaveEnabled,
      setAutoSaveEnabled,
      upsertSavedHistory,
      deleteSavedHistory,
      selectedIntent,
      setSelectedIntent,
      addItem,
      updateItem,
      deleteItem,
      createRequest,
      updateRequestStatus,
    }),
    [
      currentUser,
      accountType,
      userName,
      authModalVisible,
      authModalDefaultType,
      authModalReason,
      openAuthModal,
      closeAuthModal,
      signIn,
      signOut,
      setAccountType,
      items,
      requests,
      savedHistory,
      autoSaveEnabled,
      upsertSavedHistory,
      deleteSavedHistory,
      selectedIntent,
      addItem,
      updateItem,
      deleteItem,
      createRequest,
      updateRequestStatus,
    ]
  );

  return <ReLifeContext.Provider value={value}>{children}</ReLifeContext.Provider>;
}

export function useReLifeStore() {
  const ctx = useContext(ReLifeContext);
  if (!ctx) {
    throw new Error('useReLifeStore must be used inside ReLifeProvider');
  }
  return ctx;
}
