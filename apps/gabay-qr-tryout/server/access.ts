import type { ServerState } from './model.ts';
import { ScanValidationError } from './qrDomain.ts';

export function requireSignedInAccount(state: ServerState, accountId: string | null) {
  const account = state.accounts.find(candidate => candidate.id === accountId && candidate.status !== 'disabled');
  if (!account) throw new ScanValidationError('sign-in-required', 'Sign in to access GABAY.', 401);
  return account;
}
