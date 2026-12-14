import { randomUUID } from 'node:crypto';
import type { SupportRequestCategory } from '../src/types/support.ts';

interface StoredSupportRequest {
  reference: string;
  issueCategory: SupportRequestCategory;
}

const supportRequests = new Map<string, StoredSupportRequest>();
const maxStoredRequests = 1000;

export function createDemoSupportRequest(issueCategory: SupportRequestCategory): string {
  let reference: string;
  do {
    reference = `DEMO-TKT-${randomUUID().slice(0, 8).toUpperCase()}`;
  } while (supportRequests.has(reference));

  if (supportRequests.size >= maxStoredRequests) {
    const oldestReference = supportRequests.keys().next().value;
    if (oldestReference) supportRequests.delete(oldestReference);
  }
  supportRequests.set(reference, { reference, issueCategory });
  return reference;
}
