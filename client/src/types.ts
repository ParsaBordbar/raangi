export interface UserStats {
  colors: number;
  palettes: number;
  likes: number;
}

export interface AuthUser {
  id: number;
  email: string;
  username: string;
  name: string;
  bio: string;
  avatar?: string | null;
  createdAt: string;
  stats: UserStats;
}

export interface PublicProfile {
  username: string;
  name: string;
  bio: string;
  avatar?: string | null;
  createdAt: string;
  stats: UserStats;
}

export interface CreatorSummary {
  username: string;
  name: string;
  avatar?: string | null;
  colors: number;
  palettes: number;
}

export interface TagSummary {
  tag: string;
  count: number;
}

export interface Meta {
  stats: { colors: number; palettes: number; creators: number };
  colorTags: TagSummary[];
  paletteTags: TagSummary[];
  creators: CreatorSummary[];
}

export interface ColorItem {
  id: number;
  hex: string;
  name: string;
  description: string;
  tags: string[];
  createdAt: string;
  createdBy: { username: string; name: string };
  likes: number;
  likedByMe: boolean;
}

export interface PaletteItem {
  id: number;
  name: string;
  description: string;
  colors: string[];
  tags: string[];
  createdAt: string;
  createdBy: { username: string; name: string };
  likes: number;
  likedByMe: boolean;
}

export interface Paged<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

export interface ProfileResponse {
  user: PublicProfile;
  colors: ColorItem[];
  palettes: PaletteItem[];
}
