import type {
  AuthUser,
  ColorItem,
  Meta,
  Paged,
  PaletteItem,
  ProfileResponse,
} from '../types';

export class ApiError extends Error {
  status: number;
  field?: string;
  hex?: string;

  constructor(message: string, status: number, field?: string, hex?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.field = field;
    this.hex = hex;
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  signal?: AbortSignal;
}

/**
 * Absolute API origin for the split deployment: the client is served from
 * raangi.ir (GitHub Pages) while the API lives on api.raangi.ir. Empty in
 * dev, where the Vite proxy keeps everything same-origin.
 */
export const API_BASE: string = import.meta.env.VITE_API_URL ?? '';

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, signal } = options;
  let response: Response;
  try {
    response = await fetch(`${API_BASE}/api${path}`, {
      method,
      credentials: 'include',
      signal,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    if ((error as Error).name === 'AbortError') throw error;
    throw new ApiError('Cannot reach the server. Check your connection and try again.', 0);
  }
  const data = (await response.json().catch(() => null)) as
    | (T & { error?: string; field?: string; hex?: string })
    | null;
  if (!response.ok) {
    throw new ApiError(
      data?.error ?? 'Something went wrong. Please try again.',
      response.status,
      data?.field,
      data?.hex
    );
  }
  return data as T;
}

function toQuery(params: Record<string, string | number | undefined | null>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
  }
  const text = query.toString();
  return text ? `?${text}` : '';
}

export interface ListParams {
  q?: string;
  tag?: string;
  sort?: 'new' | 'popular';
  limit?: number;
  offset?: number;
  signal?: AbortSignal;
}

export const api = {
  me: (signal?: AbortSignal) => request<{ user: AuthUser | null }>('/auth/me', { signal }),

  login: (email: string, password: string) =>
    request<{ user: AuthUser }>('/auth/login', { method: 'POST', body: { email, password } }),

  register: (payload: { name: string; username: string; email: string; password: string }) =>
    request<{ user: AuthUser }>('/auth/register', { method: 'POST', body: payload }),

  logout: () => request<{ ok: true }>('/auth/logout', { method: 'POST' }),

  updateMe: (payload: { name: string; bio: string }) =>
    request<{ user: AuthUser }>('/me', { method: 'PATCH', body: payload }),

  getMeta: (signal?: AbortSignal) => request<Meta>('/meta', { signal }),

  getProfile: (username: string, signal?: AbortSignal) =>
    request<ProfileResponse>(`/users/${encodeURIComponent(username)}`, { signal }),

  getColors: (params: ListParams) =>
    request<Paged<ColorItem>>(
      `/colors${toQuery({ ...params, signal: undefined })}`,
      { signal: params.signal }
    ),

  getColor: (hex: string, signal?: AbortSignal) =>
    request<{ color: ColorItem }>(`/colors/${encodeURIComponent(hex)}`, { signal }),

  addColor: (payload: { hex: string; name: string; description: string; tags: string[] }) =>
    request<{ color: ColorItem }>('/colors', { method: 'POST', body: payload }),

  deleteColor: (hex: string) =>
    request<{ ok: true }>(`/colors/${encodeURIComponent(hex)}`, { method: 'DELETE' }),

  likeColor: (hex: string) =>
    request<{ liked: boolean; likes: number }>(`/colors/${encodeURIComponent(hex)}/like`, {
      method: 'POST',
    }),

  getPalettes: (params: ListParams) =>
    request<Paged<PaletteItem>>(
      `/palettes${toQuery({ ...params, signal: undefined })}`,
      { signal: params.signal }
    ),

  getPalette: (id: number, signal?: AbortSignal) =>
    request<{ palette: PaletteItem }>(`/palettes/${id}`, { signal }),

  addPalette: (payload: {
    name: string;
    description: string;
    colors: string[];
    tags: string[];
  }) => request<{ palette: PaletteItem }>('/palettes', { method: 'POST', body: payload }),

  deletePalette: (id: number) =>
    request<{ ok: true }>(`/palettes/${id}`, { method: 'DELETE' }),

  likePalette: (id: number) =>
    request<{ liked: boolean; likes: number }>(`/palettes/${id}/like`, { method: 'POST' }),
};
