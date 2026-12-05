import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import type { ItemAnalysisResult } from '@/services/gemini-analyser';
import {
  hashPassword,
  loadDatabase,
  saveDatabase,
  StoredUserRecord,
} from '@/services/relife-db';

export type AccountType = 'user' | 'organisation';

export interface AuthUser {
  id: string;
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

export type RequestCategoryName =
  | 'Furniture'
  | 'Clean Clothes'
  | 'Working Home Appliances'
  | 'Books'
  | 'Toys'
  | 'Bedding & Linens'
  | 'Kitchenware'
  | 'Care & Mobility Aids';

export type RequestUrgency = 'Low' | 'Medium' | 'High';

export interface RequestCategoryOption {
  id: string;
  name: RequestCategoryName;
  icon: string;
  suggestions: string[];
}

export const REQUEST_CATEGORY_CATALOG: RequestCategoryOption[] = [
  {
    id: 'furniture',
    name: 'Furniture',
    icon: 'bed-outline',
    suggestions: ['Sofa', 'Chairs', 'Dining Table', 'Study Desk', 'Bookshelf', 'Cabinet'],
  },
  {
    id: 'clothes',
    name: 'Clean Clothes',
    icon: 'shirt-outline',
    suggestions: ['Adult Clothing', "Children's Clothing", 'Winter Coats', 'Shoes', 'Uniforms'],
  },
  {
    id: 'appliances',
    name: 'Working Home Appliances',
    icon: 'flash-outline',
    suggestions: ['Standing Fan', 'Rice Cooker', 'Microwave', 'Electric Kettle', 'Washing Machine'],
  },
  {
    id: 'books',
    name: 'Books',
    icon: 'book-outline',
    suggestions: ["Children's Storybooks", 'School Textbooks', 'Novels', 'Activity Books'],
  },
  {
    id: 'toys',
    name: 'Toys',
    icon: 'game-controller-outline',
    suggestions: ['Educational Toys', 'Board Games', 'Building Blocks', 'Plush Toys', 'Bicycles'],
  },
  {
    id: 'bedding',
    name: 'Bedding & Linens',
    icon: 'layers-outline',
    suggestions: ['Blankets', 'Bed Sheets', 'Pillows', 'Towels'],
  },
  {
    id: 'kitchenware',
    name: 'Kitchenware',
    icon: 'restaurant-outline',
    suggestions: ['Plates & Bowls', 'Pots & Pans', 'Cutlery Sets', 'Food Containers'],
  },
  {
    id: 'care',
    name: 'Care & Mobility Aids',
    icon: 'medkit-outline',
    suggestions: ['Wheelchair', 'Walking Cane', 'Walker', 'First Aid Supplies'],
  },
];

export interface CategoryItemRequest {
  id: string;
  requesterName: string;
  requesterType: AccountType;
  title: string;
  categories: RequestCategoryName[];
  specificItems: string[];
  urgency: RequestUrgency;
  preferredCondition: string;
  location: string;
  notes: string;
  status: 'open' | 'fulfilled';
  createdAt: string;
}

export interface CreateCategoryRequestInput {
  title: string;
  categories: RequestCategoryName[];
  specificItems: string[];
  urgency: RequestUrgency;
  preferredCondition: string;
  location: string;
  notes: string;
  requesterOverride?: AuthUser;
}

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
  requesterEmail: string;
  requesterType: AccountType;
  message: string;
  isAutoMatch?: boolean;
  status: 'pending' | 'approved' | 'declined' | 'cancelled';
  createdAt: string;
}

export interface OrganisationNeed {
  id: string;
  orgName: string;
  orgEmail: string;
  category: ItemCategory;
  needTitle: string;
  notes?: string;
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

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  accountType: AccountType;
}

export interface LoginInput {
  email: string;
  password: string;
}

export type AuthResult =
  | { ok: true; user: AuthUser }
  | { ok: false; error: string };

export interface AuthPromptOptions {
  defaultAccountType?: AccountType;
  reason?: string;
  onSuccess?: (user: AuthUser) => void;
}

interface ReLifeContextValue {
  dbLoaded: boolean;
  currentUser: AuthUser | null;
  accountType: AccountType;
  userName: string;
  authModalVisible: boolean;
  authModalDefaultType: AccountType;
  authModalReason: string | null;
  openAuthModal: (options?: AuthPromptOptions) => void;
  closeAuthModal: () => void;
  registerAccount: (input: RegisterInput) => AuthResult;
  loginAccount: (input: LoginInput) => AuthResult;
  signOut: () => void;
  setAccountType: (type: AccountType) => void;
  items: ReLifeItem[];
  requests: ReLifeRequest[];
  orgNeeds: OrganisationNeed[];
  addOrgNeed: (input: { category: ItemCategory; needTitle: string; notes?: string }) => void;
  savedHistory: SavedHistoryEntry[];
  autoSaveEnabled: boolean;
  setAutoSaveEnabled: (enabled: boolean) => void;
  upsertSavedHistory: (input: SaveHistoryInput) => SavedHistoryEntry;
  deleteSavedHistory: (id: string) => void;
  categoryRequests: CategoryItemRequest[];
  selectedIntent: ItemIntent;
  setSelectedIntent: (intent: ItemIntent) => void;
  addItem: (input: AddItemInput) => { item: ReLifeItem; matchedOrgName: string | null };
  updateItem: (id: string, input: AddItemInput) => void;
  deleteItem: (id: string) => void;
  createRequest: (itemId: string, message: string, requesterOverride?: AuthUser) => boolean;
  deleteRequest: (requestId: string) => void;
  updateRequestStatus: (requestId: string, status: 'approved' | 'declined') => void;
  updateRequestMessage: (requestId: string, message: string) => void;
  cancelRequest: (requestId: string) => void;
  createCategoryRequest: (input: CreateCategoryRequestInput) => CategoryItemRequest;
  toggleCategoryRequestStatus: (id: string) => void;
  deleteCategoryRequest: (id: string) => void;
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
    description:
      'Sturdy oak desk, minor scratches on the surface. Great for students or study corners.',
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

const INITIAL_ORG_NEEDS: OrganisationNeed[] = [
  {
    id: 'need-1',
    orgName: "Hope Children's Home",
    orgEmail: 'hope@childrenshome.sg',
    category: 'Books',
    needTitle: 'Storybooks, textbooks & school reading materials',
    notes: 'For ages 6–14 reading corner',
    createdAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 'need-2',
    orgName: 'Care Haven Family Shelter',
    orgEmail: 'care@havenshelter.sg',
    category: 'Clothing',
    needTitle: 'Clean everyday clothes, jackets & shoes',
    notes: 'All sizes welcome',
    createdAt: '2026-12-01T09:00:00.000Z',
  },
  {
    id: 'need-3',
    orgName: 'SilverCare Seniors Centre',
    orgEmail: 'hello@silvercare.sg',
    category: 'Furniture',
    needTitle: 'Study desks, chairs & small shelves',
    notes: 'Sturdy condition preferred',
    createdAt: '2026-12-02T10:00:00.000Z',
  },
  {
    id: 'need-4',
    orgName: 'YouthTech Community Hub',
    orgEmail: 'tech@youthhub.sg',
    category: 'Electronics',
    needTitle: 'Working laptops, tablets, lamps & accessories',
    notes: 'For student digital access',
    createdAt: '2026-12-02T11:00:00.000Z',
  },
  {
    id: 'need-5',
    orgName: 'ActiveKids Welfare Home',
    orgEmail: 'active@kidshome.sg',
    category: 'Sports & Outdoors',
    needTitle: 'Bicycles, balls & outdoor play gear',
    notes: 'Safe working brakes and parts',
    createdAt: '2026-12-03T10:00:00.000Z',
  },
];

const INITIAL_USERS: StoredUserRecord[] = [
  {
    id: 'user-demo-1',
    name: 'Alex Tan',
    email: 'alex@example.com',
    passwordHash: hashPassword('alex@example.com', 'ReLifeDemo123!'),
    accountType: 'user',
    createdAt: '2026-12-01T08:00:00.000Z',
  },
];

const INITIAL_REQUESTS: ReLifeRequest[] = [
  {
    id: 'req-sample-1',
    itemId: 'item-1',
    itemTitle: 'Wooden Study Desk',
    requesterName: 'Elderly Home 123',
    requesterEmail: 'elderlyhome123@example.com',
    requesterType: 'organisation',
    message: 'Can pick up this Saturday morning between 10am–12pm.',
    status: 'pending',
    createdAt: '2026-12-04T10:15:00.000Z',
  },
];

const INITIAL_CATEGORY_REQUESTS: CategoryItemRequest[] = [
  {
    id: 'catreq-1',
    requesterName: 'Elderly Home 123',
    requesterType: 'organisation',
    title: 'Living Room Seating Needed',
    categories: ['Furniture'],
    specificItems: ['Sofa', 'Chairs'],
    urgency: 'High',
    preferredCondition: 'Good / Working',
    location: '123 Silver Oak Ave, North District',
    notes: 'Looking for comfortable sofas and sturdy chairs with armrests for residents.',
    status: 'open',
    createdAt: '2026-12-01T09:00:00.000Z',
  },
  {
    id: 'catreq-2',
    requesterName: 'Orphanage ABC',
    requesterType: 'organisation',
    title: 'Reading Corner & Playroom Items',
    categories: ['Books', 'Toys'],
    specificItems: ["Children's Storybooks", 'Educational Toys', 'Board Games'],
    urgency: 'Medium',
    preferredCondition: 'Clean & Complete',
    location: '45 Sunshine Rd, Central Park Area',
    notes: 'Collecting age-appropriate books and toys for children aged 4–12.',
    status: 'open',
    createdAt: '2026-12-03T14:30:00.000Z',
  },
];

const ReLifeContext = createContext<ReLifeContextValue | null>(null);

function toAuthUser(record: StoredUserRecord): AuthUser {
  return {
    id: record.id,
    name: record.name,
    email: record.email,
    accountType: record.accountType,
  };
}

export function ReLifeProvider({ children }: { children: React.ReactNode }) {
  const [dbLoaded, setDbLoaded] = useState(false);
  const [users, setUsers] = useState<StoredUserRecord[]>(INITIAL_USERS);
  const [activeSessionEmail, setActiveSessionEmail] = useState<string | null>(null);
  const [items, setItems] = useState<ReLifeItem[]>(INITIAL_ITEMS);
  const [requests, setRequests] = useState<ReLifeRequest[]>(INITIAL_REQUESTS);
  const [orgNeeds, setOrgNeeds] = useState<OrganisationNeed[]>(INITIAL_ORG_NEEDS);
  const [categoryRequests, setCategoryRequests] = useState<CategoryItemRequest[]>(
    INITIAL_CATEGORY_REQUESTS
  );
  const [savedHistoryByEmail, setSavedHistoryByEmail] = useState<
    Record<string, SavedHistoryEntry[]>
  >({});
  const [autoSaveEnabled, setAutoSaveEnabled] = useState(true);
  const [selectedIntent, setSelectedIntent] = useState<ItemIntent>('Reuse');

  const [authModalVisible, setAuthModalVisible] = useState(false);
  const [authModalDefaultType, setAuthModalDefaultType] = useState<AccountType>('user');
  const [authModalReason, setAuthModalReason] = useState<string | null>(null);
  const onAuthSuccessRef = useRef<((user: AuthUser) => void) | undefined>(undefined);

  // Hydrate database on startup
  useEffect(() => {
    let active = true;
    loadDatabase().then((persisted) => {
      if (!active) return;
      if (persisted) {
        setUsers(persisted.users.length > 0 ? persisted.users : INITIAL_USERS);
        setActiveSessionEmail(persisted.activeSessionEmail);
        setItems(persisted.items.length > 0 ? persisted.items : INITIAL_ITEMS);
        setRequests(persisted.requests);
        if (persisted.orgNeeds && persisted.orgNeeds.length > 0) {
          setOrgNeeds(persisted.orgNeeds);
        }
        setSavedHistoryByEmail(persisted.savedHistoryByEmail);
        setAutoSaveEnabled(persisted.autoSaveEnabled);
      }
      setDbLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Persist database whenever data changes after initial load
  useEffect(() => {
    if (!dbLoaded) return;
    saveDatabase({
      users,
      activeSessionEmail,
      items,
      requests,
      orgNeeds,
      savedHistoryByEmail,
      autoSaveEnabled,
    });
  }, [
    dbLoaded,
    users,
    activeSessionEmail,
    items,
    requests,
    orgNeeds,
    savedHistoryByEmail,
    autoSaveEnabled,
  ]);

  const currentUser = useMemo<AuthUser | null>(() => {
    if (!activeSessionEmail) return null;
    const match = users.find((u) => u.email === activeSessionEmail);
    return match ? toAuthUser(match) : null;
  }, [users, activeSessionEmail]);

  const accountType: AccountType = currentUser?.accountType ?? 'user';
  const userName = currentUser?.name ?? 'Guest';

  const savedHistory = useMemo(() => {
    if (!currentUser) return [];
    return savedHistoryByEmail[currentUser.email] ?? [];
  }, [currentUser, savedHistoryByEmail]);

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

  const registerAccount = useCallback(
    (input: RegisterInput): AuthResult => {
      const cleanEmail = input.email.trim().toLowerCase();
      const cleanName = input.name.trim();

      if (!cleanName) {
        return { ok: false, error: 'Please enter your name.' };
      }
      if (!cleanEmail || !cleanEmail.includes('@')) {
        return { ok: false, error: 'Please enter a valid email address.' };
      }

      const existing = users.find((u) => u.email === cleanEmail);
      if (existing) {
        return {
          ok: false,
          error: 'An account with this email already exists. Please log in instead.',
        };
      }

      const record: StoredUserRecord = {
        id: `user-${Date.now()}`,
        name: cleanName,
        email: cleanEmail,
        passwordHash: hashPassword(cleanEmail, input.password),
        accountType: input.accountType,
        createdAt: new Date().toISOString(),
      };

      const nextUser = toAuthUser(record);
      setUsers((prev) => [record, ...prev]);
      setActiveSessionEmail(cleanEmail);
      setAuthModalVisible(false);

      const callback = onAuthSuccessRef.current;
      onAuthSuccessRef.current = undefined;
      if (callback) {
        callback(nextUser);
      }

      return { ok: true, user: nextUser };
    },
    [users]
  );

  const loginAccount = useCallback(
    (input: LoginInput): AuthResult => {
      const cleanEmail = input.email.trim().toLowerCase();
      if (!cleanEmail || !cleanEmail.includes('@')) {
        return { ok: false, error: 'Please enter a valid email address.' };
      }

      const existing = users.find((u) => u.email === cleanEmail);
      if (!existing) {
        return {
          ok: false,
          error: 'No account found for this email. Please sign up first.',
        };
      }

      const candidateHash = hashPassword(cleanEmail, input.password);
      if (candidateHash !== existing.passwordHash) {
        return { ok: false, error: 'Incorrect password. Please try again.' };
      }

      const nextUser = toAuthUser(existing);
      setActiveSessionEmail(cleanEmail);
      setAuthModalVisible(false);

      const callback = onAuthSuccessRef.current;
      onAuthSuccessRef.current = undefined;
      if (callback) {
        callback(nextUser);
      }

      return { ok: true, user: nextUser };
    },
    [users]
  );

  const signOut = useCallback(() => {
    setActiveSessionEmail(null);
  }, []);

  const setAccountType = useCallback(
    (nextType: AccountType) => {
      if (!activeSessionEmail) return;
      setUsers((prev) =>
        prev.map((u) =>
          u.email === activeSessionEmail ? { ...u, accountType: nextType } : u
        )
      );
    },
    [activeSessionEmail]
  );

  const addOrgNeed = useCallback(
    (input: { category: ItemCategory; needTitle: string; notes?: string }) => {
      if (!currentUser) return;
      const newNeed: OrganisationNeed = {
        id: `need-${Date.now()}`,
        orgName: currentUser.name,
        orgEmail: currentUser.email,
        category: input.category,
        needTitle: input.needTitle.trim(),
        notes: input.notes?.trim() || undefined,
        createdAt: new Date().toISOString(),
      };
      setOrgNeeds((prev) => [newNeed, ...prev]);
    },
    [currentUser]
  );

  const addItem = useCallback(
    (input: AddItemInput): { item: ReLifeItem; matchedOrgName: string | null } => {
      const publisherEmail = currentUser?.email ?? 'guest@relife.local';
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
        publisherEmail,
        status: 'available',
        createdAt: new Date().toISOString(),
      };
      setItems((prev) => [newItem, ...prev]);

      // Auto-match Donate items with an organisation requesting the same category
      const matchedNeed = orgNeeds.find(
        (need) => need.category === newItem.category && need.orgEmail !== publisherEmail
      );

      if (matchedNeed) {
        const autoMatchRequest: ReLifeRequest = {
          id: `match-${Date.now()}`,
          itemId: newItem.id,
          itemTitle: newItem.title,
          requesterName: matchedNeed.orgName,
          requesterEmail: matchedNeed.orgEmail,
          requesterType: 'organisation',
          message: `Auto-matched with organisation need: "${matchedNeed.needTitle}"`,
          isAutoMatch: true,
          status: 'pending',
          createdAt: new Date().toISOString(),
        };
        setRequests((prev) => [autoMatchRequest, ...prev]);
        return { item: newItem, matchedOrgName: matchedNeed.orgName };
      }

      return { item: newItem, matchedOrgName: null };
    },
    [currentUser, orgNeeds]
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
        requesterEmail: actor.email,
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

  const deleteRequest = useCallback((requestId: string) => {
    setRequests((prev) => prev.filter((req) => req.id !== requestId));
  }, []);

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

  const upsertSavedHistory = useCallback(
    (input: SaveHistoryInput): SavedHistoryEntry => {
      const ownerKey = currentUser?.email ?? 'guest';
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

      setSavedHistoryByEmail((prev) => {
        const list = prev[ownerKey] ?? [];
        const exists = list.some((item) => item.id === entryId);
        const nextList = exists
          ? [entry, ...list.filter((item) => item.id !== entryId)]
          : [entry, ...list];
        return { ...prev, [ownerKey]: nextList };
      });

      return entry;
    },
    [currentUser]
  );

  const deleteSavedHistory = useCallback(
    (id: string) => {
      const ownerKey = currentUser?.email ?? 'guest';
      setSavedHistoryByEmail((prev) => {
        const list = prev[ownerKey] ?? [];
        return { ...prev, [ownerKey]: list.filter((item) => item.id !== id) };
      });
    },
    [currentUser]
  );

  const updateRequestMessage = useCallback((requestId: string, message: string) => {
    setRequests((prev) =>
      prev.map((r) => (r.id === requestId ? { ...r, message: message.trim() } : r))
    );
  }, []);

  const cancelRequest = useCallback((requestId: string) => {
    setRequests((prev) =>
      prev.map((r) => (r.id === requestId ? { ...r, status: 'cancelled' } : r))
    );
  }, []);

  const createCategoryRequest = useCallback(
    (input: CreateCategoryRequestInput): CategoryItemRequest => {
      const actor = input.requesterOverride ?? currentUser;
      const cleanTitle =
        input.title.trim() || `${input.categories.join(' & ')} Needed`;

      const nextReq: CategoryItemRequest = {
        id: `catreq-${Date.now()}`,
        requesterName: actor?.name ?? 'Community Requester',
        requesterType: actor?.accountType ?? accountType,
        title: cleanTitle,
        categories: input.categories,
        specificItems: input.specificItems,
        urgency: input.urgency,
        preferredCondition: input.preferredCondition,
        location: input.location.trim(),
        notes: input.notes.trim(),
        status: 'open',
        createdAt: new Date().toISOString(),
      };
      setCategoryRequests((prev) => [nextReq, ...prev]);
      return nextReq;
    },
    [currentUser, accountType]
  );

  const toggleCategoryRequestStatus = useCallback((id: string) => {
    setCategoryRequests((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, status: r.status === 'open' ? 'fulfilled' : 'open' } : r
      )
    );
  }, []);

  const deleteCategoryRequest = useCallback((id: string) => {
    setCategoryRequests((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const value = useMemo(
    () => ({
      dbLoaded,
      currentUser,
      accountType,
      userName,
      authModalVisible,
      authModalDefaultType,
      authModalReason,
      openAuthModal,
      closeAuthModal,
      registerAccount,
      loginAccount,
      signOut,
      setAccountType,
      items,
      requests,
      orgNeeds,
      addOrgNeed,
      savedHistory,
      autoSaveEnabled,
      setAutoSaveEnabled,
      upsertSavedHistory,
      deleteSavedHistory,
      categoryRequests,
      selectedIntent,
      setSelectedIntent,
      addItem,
      updateItem,
      deleteItem,
      createRequest,
      deleteRequest,
      updateRequestStatus,
      updateRequestMessage,
      cancelRequest,
      createCategoryRequest,
      toggleCategoryRequestStatus,
      deleteCategoryRequest,
    }),
    [
      dbLoaded,
      currentUser,
      accountType,
      userName,
      authModalVisible,
      authModalDefaultType,
      authModalReason,
      openAuthModal,
      closeAuthModal,
      registerAccount,
      loginAccount,
      signOut,
      setAccountType,
      items,
      requests,
      orgNeeds,
      addOrgNeed,
      savedHistory,
      autoSaveEnabled,
      upsertSavedHistory,
      deleteSavedHistory,
      categoryRequests,
      selectedIntent,
      addItem,
      updateItem,
      deleteItem,
      createRequest,
      deleteRequest,
      updateRequestStatus,
      updateRequestMessage,
      cancelRequest,
      createCategoryRequest,
      toggleCategoryRequestStatus,
      deleteCategoryRequest,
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
