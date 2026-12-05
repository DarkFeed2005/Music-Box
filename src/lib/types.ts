export type TrackKind = "youtube" | "file";

export interface Track {
  id: string;
  kind: TrackKind;
  title: string;
  artist?: string;
  thumb?: string;
  ytId?: string;
  size?: number;
  duration?: number;
  mime?: string;
  favourite: boolean;
  addedAt: number;
}

export interface Playlist {
  id: string;
  name: string;
  trackIds: string[];
  createdAt: number;
}

export type RepeatMode = "off" | "all" | "one";
export type SortKey = "recent" | "title" | "artist" | "favourites";
export type ViewMode = "list" | "grid";
