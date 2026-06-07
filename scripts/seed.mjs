/**
 * Seed script — populates a demo company, board, posts, votes, and comments so
 * the app looks alive for screenshots / demos.
 *
 * Uses the Supabase service-role key (bypasses RLS) and the Admin Auth API to
 * create real auth users — required because posts/votes/comments reference
 * auth.users. Idempotent: re-running wipes the previous demo company first.
 *
 * Run with:  npm run seed
 *
 * Demo login after seeding:
 *   email:    demo@feedbackboard.dev
 *   password: demo123456
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { createClient } from "@supabase/supabase-js";

// ── Load .env.local manually (no dotenv dependency) ──
const __dirname = dirname(fileURLToPath(import.meta.url));
const envPath = join(__dirname, "..", ".env.local");
try {
  const raw = readFileSync(envPath, "utf8");
  for (const line of raw.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    if (!(key in process.env)) process.env[key] = value;
  }
} catch {
  console.error("Could not read .env.local — create it from .env.example first.");
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local.",
  );
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const OWNER = { email: "demo@feedbackboard.dev", password: "demo123456" };
const VOTERS = [
  { email: "alex@example.com", password: "voter123456" },
  { email: "sam@example.com", password: "voter123456" },
  { email: "jordan@example.com", password: "voter123456" },
  { email: "taylor@example.com", password: "voter123456" },
  { email: "casey@example.com", password: "voter123456" },
];

const POSTS = [
  {
    title: "Add dark mode",
    description:
      "A dark theme would be much easier on the eyes for late-night sessions. Please respect the OS setting too.",
    status: "planned",
    votes: 5,
  },
  {
    title: "Slack integration",
    description:
      "Push new feedback and status changes into a Slack channel so the team sees them without checking the dashboard.",
    status: "in_progress",
    votes: 4,
  },
  {
    title: "Export posts to CSV",
    description: "Let admins export all posts and vote counts for reporting.",
    status: "open",
    votes: 3,
  },
  {
    title: "Email notifications on status change",
    description:
      "Notify the author when their request moves to planned / in progress / done.",
    status: "open",
    votes: 3,
  },
  {
    title: "Custom board branding",
    description: "Upload a logo and set an accent color per board.",
    status: "open",
    votes: 2,
  },
  {
    title: "Merge duplicate posts",
    description:
      "Admins should be able to merge two posts and combine their votes.",
    status: "open",
    votes: 2,
  },
  {
    title: "Public roadmap view",
    description: "A kanban-style view grouping posts by status.",
    status: "done",
    votes: 4,
  },
  {
    title: "Markdown in descriptions",
    description: "Was requested a while ago — shipped!",
    status: "done",
    votes: 1,
  },
];

/** Find an existing auth user by email, paging through the admin list. */
async function findUserByEmail(email) {
  let page = 1;
  for (;;) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage: 200,
    });
    if (error) throw error;
    const match = data.users.find((u) => u.email === email);
    if (match) return match;
    if (data.users.length < 200) return null;
    page += 1;
  }
}

/** Create the user if absent; return the user record either way. */
async function ensureUser({ email, password }) {
  const existing = await findUserByEmail(email);
  if (existing) return existing;
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error) throw error;
  return data.user;
}

async function main() {
  console.log("→ Ensuring demo users…");
  const owner = await ensureUser(OWNER);
  const voters = [];
  for (const v of VOTERS) voters.push(await ensureUser(v));
  console.log(`  owner: ${owner.email} (+${voters.length} voters)`);

  // Clean up any previous demo company (cascades to boards/posts/votes/comments).
  console.log("→ Removing previous demo data…");
  await supabase.from("companies").delete().eq("owner_id", owner.id);

  console.log("→ Creating company + board…");
  const { data: company, error: companyErr } = await supabase
    .from("companies")
    .insert({ name: "Acme Inc.", owner_id: owner.id, plan: "pro" })
    .select("*")
    .single();
  if (companyErr) throw companyErr;

  const { data: board, error: boardErr } = await supabase
    .from("boards")
    .insert({
      company_id: company.id,
      name: "Product Roadmap",
      slug: "acme-roadmap",
      is_public: true,
    })
    .select("*")
    .single();
  if (boardErr) throw boardErr;

  console.log("→ Creating posts + votes + comments…");
  for (const p of POSTS) {
    const { data: post, error: postErr } = await supabase
      .from("posts")
      .insert({
        board_id: board.id,
        author_id: voters[0].id,
        title: p.title,
        description: p.description,
        status: p.status,
      })
      .select("*")
      .single();
    if (postErr) throw postErr;

    // Insert N distinct votes; the DB trigger increments vote_count for us.
    const voteRows = voters.slice(0, p.votes).map((u) => ({
      post_id: post.id,
      user_id: u.id,
    }));
    if (voteRows.length) {
      const { error: voteErr } = await supabase.from("votes").insert(voteRows);
      if (voteErr) throw voteErr;
    }
  }

  // A couple of comments on the top post.
  const { data: topPost } = await supabase
    .from("posts")
    .select("id")
    .eq("board_id", board.id)
    .order("vote_count", { ascending: false })
    .limit(1)
    .single();
  if (topPost) {
    await supabase.from("comments").insert([
      {
        post_id: topPost.id,
        author_id: voters[1].id,
        body: "Yes please! Would use this every day.",
      },
      {
        post_id: topPost.id,
        author_id: voters[2].id,
        body: "+1 — please also follow the system preference automatically.",
      },
    ]);
  }

  console.log("\n✅ Seed complete.");
  console.log(`   Public board:  /b/${board.slug}`);
  console.log(`   Log in as:     ${OWNER.email} / ${OWNER.password}`);
}

main().catch((err) => {
  console.error("\n❌ Seed failed:", err.message ?? err);
  process.exit(1);
});
