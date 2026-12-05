import AsyncStorage from '@react-native-async-storage/async-storage';

import type {
  AccountType,
  OrganisationNeed,
  ReLifeItem,
  ReLifeRequest,
  SavedHistoryEntry,
} from '@/context/relife-store';

export interface StoredUserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  accountType: AccountType;
  createdAt: string;
}

export interface PersistedDatabase {
  users: StoredUserRecord[];
  activeSessionEmail: string | null;
  items: ReLifeItem[];
  requests: ReLifeRequest[];
  orgNeeds?: OrganisationNeed[];
  savedHistoryByEmail: Record<string, SavedHistoryEntry[]>;
  autoSaveEnabled: boolean;
}

const DB_KEY = '@relife_app_database_v1';

/**
 * Deterministic salted hash so passwords are never stored in plain text.
 * (Works identically on iOS, Android, and Web without extra native modules.)
 */
export function hashPassword(email: string, password: string): string {
  const input = `relife::v1::${email.trim().toLowerCase()}::${password}`;
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 =
    Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
    Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 =
    Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
    Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const partA = (h2 >>> 0).toString(16).padStart(8, '0');
  const partB = (h1 >>> 0).toString(16).padStart(8, '0');
  return `h1_${partA}${partB}`;
}

export async function loadDatabase(): Promise<PersistedDatabase | null> {
  try {
    const raw = await AsyncStorage.getItem(DB_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedDatabase>;
    if (!parsed || typeof parsed !== 'object') return null;

    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      activeSessionEmail:
        typeof parsed.activeSessionEmail === 'string' ? parsed.activeSessionEmail : null,
      items: Array.isArray(parsed.items) ? parsed.items : [],
      requests: Array.isArray(parsed.requests) ? parsed.requests : [],
      orgNeeds: Array.isArray(parsed.orgNeeds) ? parsed.orgNeeds : undefined,
      savedHistoryByEmail:
        parsed.savedHistoryByEmail && typeof parsed.savedHistoryByEmail === 'object'
          ? parsed.savedHistoryByEmail
          : {},
      autoSaveEnabled:
        typeof parsed.autoSaveEnabled === 'boolean' ? parsed.autoSaveEnabled : true,
    };
  } catch {
    return null;
  }
}

export async function saveDatabase(db: PersistedDatabase): Promise<void> {
  try {
    await AsyncStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota/serialization issues gracefully
  }
}
