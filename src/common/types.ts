export type PagePost = {
  id: number;
  user_id: number;
  source: string;
  updated_at: string;
  created_at: string;
  name?: string;
  picture?: string | null;
  comments: number | string;
  likes: number | string;
  draft: boolean;
  liked: boolean;
  account?: string | null;
};

export type PublicUser = { id: number; name: string; picture: string };
