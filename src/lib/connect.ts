import { getSupabase } from "@/lib/supabase";
import type { EditorialStatus } from "@/lib/content";

/** A directory entry: the fixed, safe column set exposed by the `directory` view. */
export type DirectoryEntry = {
  id: string; display_name: string; headline: string | null; organisation: string | null; country_code: string | null;
  bio: string | null; expertise: string[]; languages: string[]; verified_expert: boolean; public_roles: string[];
};
export type CommunityOverview = { id: string; slug: string; name_fr: string; name_en: string; name_ar?: string | null; description_fr: string | null; description_en: string | null; description_ar?: string | null; theme: string | null; member_count: number };
export type Community = Omit<CommunityOverview, "member_count"> & { status: EditorialStatus; updated_at: string };
export type Post = { id: string; community_id: string; author_id: string; author_name: string | null; body: string; created_at: string; edited_at: string | null; hidden: boolean; hidden_reason: string | null };
export type Member = { community_id: string; user_id: string; role: "member" | "moderator"; joined_at: string };
export type Report = { id: string; post_id: string; reason: string; created_at: string; resolved_at: string | null };

const must = <T,>(r: { data: T; error: { message: string } | null }): T => { if (r.error) throw new Error(r.error.message); return r.data; };
const COMMUNITY_COLS = "id, slug, name_fr, name_en, name_ar, description_fr, description_en, description_ar, theme, status, updated_at";

export const connectApi = {
  async directory() {
    const sb = await getSupabase();
    return must(await sb.from("directory").select("*").order("display_name")) as DirectoryEntry[];
  },
  async communities() {
    const sb = await getSupabase();
    return must(await sb.from("community_overview").select("*").order("name_fr")) as CommunityOverview[];
  },
  async community(slug: string) {
    const sb = await getSupabase();
    return (must(await sb.from("community_overview").select("*").eq("slug", slug)) as CommunityOverview[])[0] ?? null;
  },
  /** The caller's own memberships (RLS: a member sees their own rows; the user filter matters for moderators/admins). */
  async myMemberships(userId: string) {
    const sb = await getSupabase();
    return must(await sb.from("community_members").select("community_id, user_id, role, joined_at").eq("user_id", userId)) as Member[];
  },
  async join(communityId: string) { const sb = await getSupabase(); must(await sb.from("community_members").insert({ community_id: communityId })); },
  async leave(communityId: string, userId: string) { const sb = await getSupabase(); must(await sb.from("community_members").delete().eq("community_id", communityId).eq("user_id", userId)); },
  async feed(communityId: string) {
    const sb = await getSupabase();
    return must(await sb.from("community_feed").select("*").eq("community_id", communityId).order("created_at", { ascending: false }).limit(200)) as Post[];
  },
  async post(communityId: string, body: string) { const sb = await getSupabase(); must(await sb.from("community_posts").insert({ community_id: communityId, body })); },
  async editPost(id: string, body: string) { const sb = await getSupabase(); must(await sb.from("community_posts").update({ body }).eq("id", id)); },
  async deletePost(id: string) { const sb = await getSupabase(); must(await sb.from("community_posts").delete().eq("id", id)); },
  async setHidden(id: string, hidden: boolean, reason: string | null) { const sb = await getSupabase(); must(await sb.from("community_posts").update({ hidden, hidden_reason: hidden ? reason : null }).eq("id", id)); },
  async report(postId: string, reason: string) { const sb = await getSupabase(); must(await sb.from("post_reports").insert({ post_id: postId, reason })); },
  async reports(postIds: string[]) {
    if (!postIds.length) return [] as Report[];
    const sb = await getSupabase();
    return must(await sb.from("post_reports").select("id, post_id, reason, created_at, resolved_at").in("post_id", postIds).is("resolved_at", null)) as Report[];
  },
  async resolveReports(postId: string) { const sb = await getSupabase(); must(await sb.from("post_reports").update({ resolved_at: new Date().toISOString() }).eq("post_id", postId)); },

  // ---- staff
  async staffCommunities() {
    const sb = await getSupabase();
    return must(await sb.from("communities").select(COMMUNITY_COLS).order("updated_at", { ascending: false })) as Community[];
  },
  async saveCommunity(c: Partial<Community>) {
    const sb = await getSupabase();
    const { id, status: _s, updated_at: _u, ...row } = c;
    if (id) must(await sb.from("communities").update(row).eq("id", id));
    else must(await sb.from("communities").insert({ ...row, status: "draft" }));
  },
  async setCommunityStatus(id: string, status: EditorialStatus) { const sb = await getSupabase(); must(await sb.from("communities").update({ status }).eq("id", id)); },
  async deleteCommunity(id: string) { const sb = await getSupabase(); must(await sb.from("communities").delete().eq("id", id)); },
  /** Moderators/admins only (RLS). Names: admins can read profiles; anyone else gets null for unlisted members. */
  async members(communityId: string) {
    const sb = await getSupabase();
    const rows = must(await sb.from("community_members").select("community_id, user_id, role, joined_at").eq("community_id", communityId).order("joined_at")) as Member[];
    const ids = rows.map((r) => r.user_id);
    const names = ids.length ? (must(await sb.from("profiles").select("id, display_name").in("id", ids)) as { id: string; display_name: string }[]) : [];
    return rows.map((r) => ({ ...r, display_name: names.find((n) => n.id === r.user_id)?.display_name ?? null }));
  },
  async setMemberRole(communityId: string, userId: string, role: "member" | "moderator") {
    const sb = await getSupabase(); must(await sb.from("community_members").update({ role }).eq("community_id", communityId).eq("user_id", userId));
  },
};
