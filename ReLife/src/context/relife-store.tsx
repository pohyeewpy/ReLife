import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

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

export type ItemIntent = 'Reuse' | 'Repair' | 'Donate' | 'Recycle' | 'Give to the needy';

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
  requesterType: AccountType;
  message: string;
  status: 'pending' | 'approved' | 'declined' | 'cancelled';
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
  categoryRequests: CategoryItemRequest[];
  selectedIntent: ItemIntent;
  setSelectedIntent: (intent: ItemIntent) => void;
  addItem: (input: AddItemInput) => ReLifeItem;
  deleteItem: (id: string) => void;
  createRequest: (itemId: string, message: string, requesterOverride?: AuthUser) => boolean;
  updateRequestStatus: (requestId: string, status: 'approved' | 'declined') => void;
  updateRequestMessage: (requestId: string, message: string) => void;
  cancelRequest: (requestId: string) => void;
  deleteRequest: (requestId: string) => void;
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
    intent: 'Reuse',
    location: 'North District',
    description: 'Sturdy oak desk, minor scratches on the surface. Great for students.',
    publisherName: 'Alex Tan',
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
    publisherName: 'Alex Tan',
    status: 'available',
    createdAt: '2026-12-03T14:30:00.000Z',
  },
];

const INITIAL_REQUESTS: ReLifeRequest[] = [
  {
    id: 'req-sample-1',
    itemId: 'item-1',
    itemTitle: 'Wooden Study Desk',
    requesterName: 'Elderly Home 123',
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

export function ReLifeProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [accountType, setAccountTypeState] = useState<AccountType>('user');
  const [items, setItems] = useState<ReLifeItem[]>(INITIAL_ITEMS);
  const [requests, setRequests] = useState<ReLifeRequest[]>(INITIAL_REQUESTS);
  const [categoryRequests, setCategoryRequests] = useState<CategoryItemRequest[]>(
    INITIAL_CATEGORY_REQUESTS
  );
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
        intent: input.intent,
        location: input.location.trim(),
        description: input.description.trim(),
        photoUri: input.photoUri,
        publisherName: currentUser?.name ?? 'ReLife Member',
        status: 'available',
        createdAt: new Date().toISOString(),
      };
      setItems((prev) => [newItem, ...prev]);
      return newItem;
    },
    [currentUser]
  );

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

  const deleteRequest = useCallback((requestId: string) => {
    setRequests((prev) => prev.filter((r) => r.id !== requestId));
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
      categoryRequests,
      selectedIntent,
      setSelectedIntent,
      addItem,
      deleteItem,
      createRequest,
      updateRequestStatus,
      updateRequestMessage,
      cancelRequest,
      deleteRequest,
      createCategoryRequest,
      toggleCategoryRequestStatus,
      deleteCategoryRequest,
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
      categoryRequests,
      selectedIntent,
      addItem,
      deleteItem,
      createRequest,
      updateRequestStatus,
      updateRequestMessage,
      cancelRequest,
      deleteRequest,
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
