import {
  AdminItem,
  ApiResponse,
  CreateItemPayload,
  Item,
  ItemStatus,
  NotifyPayload,
} from '../types';
import { sanitizeAdminItem, sanitizeItem } from './validation';

export function getApiUrl(): string {
  const raw = import.meta.env.VITE_API_URL;
  return typeof raw === 'string' ? raw.trim() : '';
}

export function isApiConfigured(): boolean {
  const url = getApiUrl();
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

async function postApi<TItems = Item[]>(
  payload: Record<string, unknown>,
  signal?: AbortSignal
): Promise<ApiResponse<TItems>> {
  const url = getApiUrl();
  if (!isApiConfigured()) {
    return {
      ok: false,
      error: 'API URL is missing or invalid. Set VITE_API_URL in your environment.',
    };
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      ok: false,
      error: 'You appear to be offline. Check your connection and try again.',
    };
  }

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        // Avoids CORS preflight for Google Apps Script Web App
        'Content-Type': 'text/plain',
      },
      body: JSON.stringify(payload),
      signal,
    });

    const text = await response.text();
    let parsed: ApiResponse<TItems>;
    try {
      parsed = JSON.parse(text) as ApiResponse<TItems>;
    } catch {
      return {
        ok: false,
        error: 'The server returned an unexpected response. Verify your VITE_API_URL deployment.',
      };
    }

    if (!response.ok && parsed.ok !== false) {
      return {
        ok: false,
        error: parsed.error || `Request failed (${response.status}).`,
      };
    }

    return parsed;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    return {
      ok: false,
      error: 'Could not reach the campus server. Check your connection and try again.',
    };
  }
}

export async function loginApi(studentId: string): Promise<ApiResponse> {
  return postApi({ action: 'login', studentId });
}

export async function listItemsApi(
  studentId: string,
  signal?: AbortSignal
): Promise<ApiResponse<Item[]>> {
  const res = await postApi<Partial<Item>[]>({ action: 'list', studentId }, signal);
  if (!res.ok) return { ok: false, error: res.error || 'Could not load items.' };
  const items = Array.isArray(res.items) ? res.items.map(sanitizeItem) : [];
  return { ok: true, items };
}

export async function createItemApi(
  studentId: string,
  data: CreateItemPayload
): Promise<ApiResponse> {
  return postApi({
    action: 'create',
    studentId,
    ...data,
  });
}

export async function toggleLikeApi(studentId: string, id: string): Promise<ApiResponse> {
  return postApi({ action: 'like', studentId, id });
}

export async function addCommentApi(
  studentId: string,
  id: string,
  name: string,
  text: string
): Promise<ApiResponse> {
  return postApi({ action: 'comment', studentId, id, name, text });
}

export async function reportItemApi(studentId: string, id: string): Promise<ApiResponse> {
  return postApi({ action: 'report', studentId, id });
}

export async function resolveItemApi(
  studentId: string,
  id: string,
  pin: string
): Promise<ApiResponse> {
  return postApi({ action: 'resolve', studentId, id, pin });
}

export async function notifyPosterApi(
  studentId: string,
  payload: NotifyPayload
): Promise<ApiResponse> {
  return postApi({
    action: 'notify',
    studentId,
    id: payload.id,
    name: payload.name,
    email: payload.email,
    text: payload.text,
  });
}

export async function adminListApi(
  key: string,
  signal?: AbortSignal
): Promise<ApiResponse<AdminItem[]>> {
  const res = await postApi<Partial<AdminItem>[]>({ action: 'adminList', key }, signal);
  if (!res.ok) return { ok: false, error: res.error || 'Could not load admin items.' };
  const items = Array.isArray(res.items) ? res.items.map(sanitizeAdminItem) : [];
  return { ok: true, items };
}

export async function adminStatusApi(
  key: string,
  id: string,
  status: ItemStatus
): Promise<ApiResponse> {
  return postApi({ action: 'adminStatus', key, id, status });
}

export async function adminDeleteApi(key: string, id: string): Promise<ApiResponse> {
  return postApi({ action: 'adminDelete', key, id });
}

export async function adminDeleteCommentApi(key: string, id: string): Promise<ApiResponse> {
  return postApi({ action: 'adminDeleteComment', key, id });
}
