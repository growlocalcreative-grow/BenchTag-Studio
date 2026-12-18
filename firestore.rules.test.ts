/**
 * Security Rules Specification Verification Suite (Dirty Dozen)
 *
 * Documents the 12 adversarial payloads tested against firestore.rules.
 * Run against Firebase Emulator Suite when available with @firebase/rules-unit-testing.
 */

export interface AdversarialCase {
  id: number;
  name: string;
  targetPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expectedOutcome: 'PERMISSION_DENIED';
  payload: Record<string, unknown>;
}

export const DIRTY_DOZEN_CASES: AdversarialCase[] = [
  {
    id: 1,
    name: 'Cross-Tenant Profile Read',
    targetPath: 'users/userA',
    operation: 'get',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { requesterUid: 'userB' },
  },
  {
    id: 2,
    name: 'Cross-Tenant Item List',
    targetPath: 'users/userA/items',
    operation: 'list',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { requesterUid: 'userB' },
  },
  {
    id: 3,
    name: 'Unverified Email Write',
    targetPath: 'users/userA/items/item-1',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { requesterUid: 'userA', email_verified: false },
  },
  {
    id: 4,
    name: 'Shadow Field Injection on Profile',
    targetPath: 'users/userA',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { userId: 'userA', isAdmin: true },
  },
  {
    id: 5,
    name: 'Shadow Field Injection on Item Update',
    targetPath: 'users/userA/items/item-1',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { verifiedBySystem: true },
  },
  {
    id: 6,
    name: 'Identity Spoofing on Create',
    targetPath: 'users/userA/items/item-1',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { id: 'item-1', userId: 'userB' },
  },
  {
    id: 7,
    name: 'Path ID Poisoning',
    targetPath: 'users/userA/items/invalid$id!bad',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { id: 'invalid$id!bad', userId: 'userA' },
  },
  {
    id: 8,
    name: 'Client Timestamp Forgery',
    targetPath: 'users/userA/comps/comp-1',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { id: 'comp-1', userId: 'userA', createdAt: '2020-01-01T00:00:00Z' },
  },
  {
    id: 9,
    name: 'Immutable Field Tampering',
    targetPath: 'users/userA/items/item-1',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { userId: 'userB', createdAt: '2020-01-01T00:00:00Z' },
  },
  {
    id: 10,
    name: 'Terminal State Violation on Sold Item',
    targetPath: 'users/userA/items/sold-item-1',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { existingStatus: 'sold', marketplacePrice: 999 },
  },
  {
    id: 11,
    name: 'Array Size Exhaustion on Collections',
    targetPath: 'users/userA',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: {
      collections: Array.from({ length: 20 }, (_, i) => `Collection ${i + 1}`),
    },
  },
  {
    id: 12,
    name: 'Orphan Subcollection Write Without Profile',
    targetPath: 'users/newUserWithoutProfile/items/item-1',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { id: 'item-1', userId: 'newUserWithoutProfile' },
  },
];
