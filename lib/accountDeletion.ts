// Public account deletion requests, sent to the Somadhan API.
// Staff handle each request from the admin dashboard queue; nothing is deleted
// directly from here. Contract: POST /v1/public/account-deletion-requests
// body { fullName, email?, phone?, role?, reason? } (email or phone required) -> 201.

export const ACCOUNT_DELETION_API = 'https://api.somadhan.legal/v1/public/account-deletion-requests';
export const ACCOUNT_DELETION_REASON_MAX = 500;

export type AccountDeletionRole = 'CLIENT' | 'LAWYER' | 'UNKNOWN';

export interface AccountDeletionRequest {
  fullName: string;
  email?: string;
  phone?: string;
  role?: AccountDeletionRole;
  reason?: string;
}

export type AccountDeletionError = 'rate_limited' | 'invalid' | 'failed';
/** `null` means the request was accepted; otherwise the reason it was not. */
export type AccountDeletionResult = AccountDeletionError | null;

export async function submitAccountDeletionRequest(
  data: AccountDeletionRequest,
  request: typeof fetch = fetch,
  timeoutMs = 20000,
): Promise<AccountDeletionResult> {
  const body: AccountDeletionRequest = { fullName: data.fullName };
  if (data.email) body.email = data.email;
  if (data.phone) body.phone = data.phone;
  if (data.role) body.role = data.role;
  if (data.reason) body.reason = data.reason.slice(0, ACCOUNT_DELETION_REASON_MAX);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await request(ACCOUNT_DELETION_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
      credentials: 'omit',
      cache: 'no-store',
      signal: controller.signal,
    });
    if (response.status === 201) {
      const receipt = await response.json();
      return receipt?.status === 'PENDING' && typeof receipt.id === 'string' && receipt.id.trim()
        ? null
        : 'failed';
    }
    if (response.status === 429) return 'rate_limited';
    if (response.status === 400 || response.status === 422) return 'invalid';
    return 'failed';
  } catch {
    return 'failed';
  } finally {
    clearTimeout(timer);
  }
}
