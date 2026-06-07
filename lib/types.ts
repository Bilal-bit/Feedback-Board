// Shared domain types. These mirror the Postgres schema in
// supabase/schema.sql. In a larger project you'd generate Database types via
// `supabase gen types typescript`; for a focused portfolio app these hand-
// written types keep things readable and dependency-free.

export type Plan = "free" | "pro";

export type PostStatus =
  | "open"
  | "planned"
  | "in_progress"
  | "done"
  | "declined";

export const POST_STATUSES: PostStatus[] = [
  "open",
  "planned",
  "in_progress",
  "done",
  "declined",
];

export const STATUS_LABEL: Record<PostStatus, string> = {
  open: "Open",
  planned: "Planned",
  in_progress: "In Progress",
  done: "Done",
  declined: "Declined",
};

export interface Company {
  id: string;
  name: string;
  owner_id: string;
  plan: Plan;
  stripe_customer_id: string | null;
  created_at: string;
}

export interface Board {
  id: string;
  company_id: string;
  slug: string;
  name: string;
  is_public: boolean;
  created_at: string;
}

export interface Post {
  id: string;
  board_id: string;
  author_id: string | null;
  title: string;
  description: string | null;
  status: PostStatus;
  vote_count: number;
  created_at: string;
}

export interface Comment {
  id: string;
  post_id: string;
  author_id: string;
  body: string;
  created_at: string;
}

/** A board enriched with the number of posts it holds (dashboard view). */
export interface BoardWithCount extends Board {
  post_count: number;
}
