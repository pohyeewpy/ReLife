import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

export type UserRole = 'publisher' | 'requester';

export interface AuthUser {
  name: string;
  email: string;
  role: UserRole;
}

export type ItemCategory =
  | 'Furniture'
  | 'Electronics'
  | 'Clothing'
  | 'Books'
  | 'Sports & Outdoors'
  | 'Other';

export type ItemCondition = 'Like New' | 'Good' | 'Fair';

export type ItemIntent = 'Reuse' | 'Repair' | 'Donate' | 'Recycle' | 'Give to the needy';

export interface ReLifeItem {
  id: string;
  title: string;
  category: ItemCategory;
  condition: ItemCondition;
  intent: ItemIntent;
  location: string;
  description: string;
  photoUri?: string;
  publisherName: string;
  status: 'available' | 'claimed';
  createdAt: string;
}

export interface ReLifeRequest {
  id: string;
  itemId: string;
  itemTitle: string;
  requesterName: string;
  message: string;
  status: 'pending' | 'approved' | 'declined';
  createdAt: string;
}

interface AddItemInput {
  title: string;
  category: ItemCategory;
  condition: ItemCondition;
  intent: ItemIntent;
  location: string;
  description: string;
  photoUri?: string;
}

interface SignInInput {
  name?: string;
  email: string;
  role?: UserRole;
}

interface ReLifeContextValue {
  currentUser: AuthUser | null;
  role: UserRole;
  userName: string;
  signIn: (input: SignInInput) => void;
  signOut: () => void;
  toggleRole: () => void;
  setRole: (role: UserRole) => void;
  items: ReLifeItem[];
  requests: ReLifeRequest[];
  selectedIntent: ItemIntent;
  setSelectedIntent: (intent: ItemIntent) => void;
  addItem: (input: AddItemInput) => ReLifeItem;
  deleteItem: (id: string) => void;
  createRequest: (itemId: string, message: string) => boolean;
  updateRequestStatus: (requestId: string, status: 'approved' | 'declined') => void;
}

const INITIAL_ITEMS: ReLifeItem[] = [
  {
    id: 'item-1',
    title: 'Wooden Study Desk',
    category: 'Furniture',
    condition: 'Good',
    intent: 'Reuse',
    location: 'North District',
    description: 'Sturdy oak desk, minor scratches on the surface. Great for students.',
    publisherName: 'Alex (Publisher)',
    status: 'available',
    createdAt: '2026-12-01T09:00:00.000Z',
  },
  {
    id: 'item-2',
    title: "Children's Bicycle (20-inch)",
    category: 'Sports & Outdoors',
    condition: 'Like New',
    intent: 'Donate',
    location: 'Central Park Area',
    description: 'Outgrown by my kid. Brakes and tires recently checked.',
    publisherName: 'Alex (Publisher)',
    status: 'available',
    createdAt: '2026-12-03T14:30:00.000Z',
  },
];

const INITIAL_REQUESTS: ReLifeRequest[] = [];

const ReLifeContext = createContext<ReLifeContextValue | null>(null);

export function ReLifeProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [role, setRoleState] = useState<UserRole>('publisher');
  const [items, setItems] = useState<ReLifeItem[]>(INITIAL_ITEMS);
  const [requests, setRequests] = useState<ReLifeRequest[]>(INITIAL_REQUESTS);
  const [selectedIntent, setSelectedIntent] = useState<ItemIntent>('Reuse');

  const userName =
    currentUser?.name ?? (role === 'publisher' ? 'Alex (Publisher)' : 'Sam (Requester)');

  const signIn = useCallback((input: SignInInput) => {
    const cleanEmail = input.email.trim().toLowerCase();
    const fallbackName = cleanEmail.split('@')[0] || 'ReLife Member';
    const cleanName = (input.name ?? '').trim() || fallbackName;
    const nextRole = input.role ?? 'publisher';

    setCurrentUser({
      name: cleanName,
      email: cleanEmail,
      role: nextRole,
    });
    setRoleState(nextRole);
  }, []);

  const signOut = useCallback(() => {
    setCurrentUser(null);
  }, []);

  const setRole = useCallback((nextRole: UserRole) => {
    setRoleState(nextRole);
    setCurrentUser((prev) => (prev ? { ...prev, role: nextRole } : prev));
  }, []);

  const toggleRole = useCallback(() => {
    setRoleState((prev) => {
      const next = prev === 'publisher' ? 'requester' : 'publisher';
      setCurrentUser((user) => (user ? { ...user, role: next } : user));
      return next;
    });
  }, []);

  const addItem = useCallback(
    (input: AddItemInput): ReLifeItem => {
      const newItem: ReLifeItem = {
        id: `item-${Date.now()}`,
        title: input.title.trim(),
        category: input.category,
        condition: input.condition,
        intent: input.intent,
        location: input.location.trim(),
        description: input.description.trim(),
        photoUri: input.photoUri,
        publisherName: userName,
        status: 'available',
        createdAt: new Date().toISOString(),
      };
      setItems((prev) => [newItem, ...prev]);
      return newItem;
    },
    [userName]
  );

  const deleteItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
    setRequests((prev) => prev.filter((req) => req.itemId !== id));
  }, []);

  const createRequest = useCallback(
    (itemId: string, message: string): boolean => {
      const item = items.find((i) => i.id === itemId);
      if (!item || item.status !== 'available') {
        return false;
      }
      const newRequest: ReLifeRequest = {
        id: `req-${Date.now()}`,
        itemId,
        itemTitle: item.title,
        requesterName: userName,
        message: message.trim(),
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      setRequests((prev) => [newRequest, ...prev]);
      return true;
    },
    [items, userName]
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

  const value = useMemo(
    () => ({
      currentUser,
      role,
      userName,
      signIn,
      signOut,
      toggleRole,
      setRole,
      items,
      requests,
      selectedIntent,
      setSelectedIntent,
      addItem,
      deleteItem,
      createRequest,
      updateRequestStatus,
    }),
    [
      currentUser,
      role,
      userName,
      signIn,
      signOut,
      toggleRole,
      setRole,
      items,
      requests,
      selectedIntent,
      addItem,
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
