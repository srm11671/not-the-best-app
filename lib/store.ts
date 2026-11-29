import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { DiningVisit, SharedVisit, UserSummary, VisitShare } from "@/types"

const AUTH_REQUIRED = process.env.REQUIRE_AUTH === "true"

interface VisitRow {
  id: string
  user_id: string | null
  restaurant: string
  location: string
  date: string
  occasion: string
  companions: string[]
  overall_rating: string
  summary: string
  service_notes: string[]
  food_items: DiningVisit["foodItems"]
  items_considered: DiningVisit["itemsConsidered"]
  items_passed_on: DiningVisit["itemsPassedOn"]
  want_to_try_next_time: string[]
  total_spent: number
  price_per_person: number
  wait_time_minutes: number
  atmosphere: number
  cleanliness: number
  overall_value: number
  private_notes: string
  photos: number
  baldy_rating: number | null
  baldy_review_url: string | null
  critic_name: string | null
}

function rowToVisit(row: VisitRow): DiningVisit {
  return {
    id: row.id,
    restaurant: row.restaurant,
    location: row.location,
    date: row.date,
    occasion: row.occasion,
    companions: row.companions ?? [],
    overallRating: row.overall_rating as DiningVisit["overallRating"],
    summary: row.summary,
    serviceNotes: row.service_notes ?? [],
    foodItems: row.food_items ?? [],
    itemsConsidered: row.items_considered ?? [],
    itemsPassedOn: row.items_passed_on ?? [],
    wantToTryNextTime: row.want_to_try_next_time ?? [],
    totalSpent: Number(row.total_spent) || 0,
    pricePerPerson: Number(row.price_per_person) || 0,
    waitTimeMinutes: Number(row.wait_time_minutes) || 0,
    atmosphere: Number(row.atmosphere) || 0,
    cleanliness: Number(row.cleanliness) || 0,
    overallValue: Number(row.overall_value) || 0,
    privateNotes: row.private_notes,
    photos: Number(row.photos) || 0,
    criticRating: row.baldy_rating !== null ? Number(row.baldy_rating) : undefined,
    criticReviewUrl: row.baldy_review_url ?? undefined,
    criticName: row.critic_name ?? undefined,
  }
}

function visitToRow(visit: Omit<DiningVisit, "id">) {
  return {
    restaurant: visit.restaurant,
    location: visit.location,
    date: visit.date,
    occasion: visit.occasion,
    companions: visit.companions,
    overall_rating: visit.overallRating,
    summary: visit.summary,
    service_notes: visit.serviceNotes,
    food_items: visit.foodItems,
    items_considered: visit.itemsConsidered,
    items_passed_on: visit.itemsPassedOn,
    want_to_try_next_time: visit.wantToTryNextTime,
    total_spent: visit.totalSpent,
    price_per_person: visit.pricePerPerson,
    wait_time_minutes: visit.waitTimeMinutes,
    atmosphere: visit.atmosphere,
    cleanliness: visit.cleanliness,
    overall_value: visit.overallValue,
    private_notes: visit.privateNotes,
    photos: visit.photos,
    baldy_rating: visit.criticRating ?? null,
    baldy_review_url: visit.criticReviewUrl ?? null,
    critic_name: visit.criticName ?? null,
  }
}

// Two modes, controlled by the REQUIRE_AUTH env var:
//
// - REQUIRE_AUTH=true: private mode. Uses the per-request client tied
//   to the logged-in user's session. Combined with Row Level Security,
//   a user can only ever read/write their own rows.
//
// - REQUIRE_AUTH unset/false: open mode. Everyone shares one pool of
//   data. Uses the admin (service-role) client since there's no logged
//   -in user to scope to, and skips user_id filtering entirely.
//
// Flip the env var later to switch back to private mode -- no code
// changes needed.

async function getClientAndUser() {
  if (!AUTH_REQUIRED) {
    return { supabase: createAdminClient(), user: null as { id: string } | null }
  }
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error("Not authenticated")
  return { supabase, user }
}

export async function getVisits(): Promise<DiningVisit[]> {
  const { supabase, user } = await getClientAndUser()
  let query = supabase.from("visits").select("*").order("date", { ascending: false })
  if (AUTH_REQUIRED && user) query = query.eq("user_id", user.id)
  const { data, error } = await query
  if (error) throw new Error(error.message)
  return (data as VisitRow[]).map(rowToVisit)
}

export async function getVisit(id: string): Promise<DiningVisit | undefined> {
  const { supabase, user } = await getClientAndUser()
  let query = supabase.from("visits").select("*").eq("id", id)
  if (AUTH_REQUIRED && user) query = query.eq("user_id", user.id)
  const { data, error } = await query.maybeSingle()
  if (error) throw new Error(error.message)
  return data ? rowToVisit(data as VisitRow) : undefined
}

export async function addVisit(visit: Omit<DiningVisit, "id">): Promise<DiningVisit> {
  const { supabase, user } = await getClientAndUser()
  const id = crypto.randomUUID()
  const row = {
    id,
    ...(AUTH_REQUIRED && user ? { user_id: user.id } : {}),
    ...visitToRow(visit),
  }
  const { data, error } = await supabase.from("visits").insert(row).select("*").single()
  if (error) throw new Error(error.message)
  return rowToVisit(data as VisitRow)
}

export async function updateVisit(
  id: string,
  visit: Omit<DiningVisit, "id">
): Promise<DiningVisit | undefined> {
  const { supabase, user } = await getClientAndUser()
  let query = supabase.from("visits").update(visitToRow(visit)).eq("id", id)
  if (AUTH_REQUIRED && user) query = query.eq("user_id", user.id)
  const { data, error } = await query.select("*").maybeSingle()
  if (error) throw new Error(error.message)
  return data ? rowToVisit(data as VisitRow) : undefined
}

export async function deleteVisit(id: string): Promise<boolean> {
  const { supabase, user } = await getClientAndUser()
  let query = supabase.from("visits").delete().eq("id", id)
  if (AUTH_REQUIRED && user) query = query.eq("user_id", user.id)
  const { error } = await query
  if (error) throw new Error(error.message)
  return true
}

// ---------------------------------------------------------------------------
// Sharing. Everything below uses the signed-in user's own client (never the
// service-role client), so Row Level Security and the shared_visits view in
// supabase/migrations/010_private_by_default_with_sharing.sql decide what is
// visible. These functions only ask; the database enforces.
// ---------------------------------------------------------------------------

async function getUserClient() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error("Not authenticated")
  return { supabase, user }
}

interface SharedVisitRow extends Omit<VisitRow, "user_id" | "private_notes"> {
  owner_id: string
  owner_name: string | null
}

// Visits other people have shared with me. Read-only; no private notes.
export async function getSharedVisits(): Promise<SharedVisit[]> {
  const { supabase } = await getUserClient()
  const { data, error } = await supabase
    .from("shared_visits")
    .select("*")
    .order("date", { ascending: false })
  if (error) throw new Error(error.message)
  return (data as SharedVisitRow[]).map(sharedRowToVisit)
}

export async function getSharedVisit(id: string): Promise<SharedVisit | undefined> {
  const { supabase } = await getUserClient()
  const { data, error } = await supabase.from("shared_visits").select("*").eq("id", id).maybeSingle()
  if (error) throw new Error(error.message)
  return data ? sharedRowToVisit(data as SharedVisitRow) : undefined
}

function sharedRowToVisit(row: SharedVisitRow): SharedVisit {
  const visit = rowToVisit({ ...row, user_id: row.owner_id, private_notes: "" } as VisitRow)
  return { ...visit, privateNotes: "", ownerId: row.owner_id, ownerName: row.owner_name ?? "Someone" }
}

// People I can share with (names only).
export async function getShareTargets(): Promise<UserSummary[]> {
  const { supabase } = await getUserClient()
  const { data, error } = await supabase
    .from("user_directory")
    .select("id, display_name")
    .order("display_name", { ascending: true })
  if (error) throw new Error(error.message)
  return (data as { id: string; display_name: string }[]).map((r) => ({ id: r.id, displayName: r.display_name }))
}

// Everything I currently share, with who it is shared with.
export async function getMyShares(): Promise<VisitShare[]> {
  const { supabase, user } = await getUserClient()
  const [{ data, error }, people] = await Promise.all([
    supabase
      .from("visit_shares")
      .select("id, grantee_id, visit_id, created_at")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false }),
    getShareTargets(),
  ])
  if (error) throw new Error(error.message)
  const names = new Map(people.map((p) => [p.id, p.displayName]))
  return (data as { id: string; grantee_id: string; visit_id: string | null; created_at: string }[]).map((r) => ({
    id: r.id,
    granteeId: r.grantee_id,
    granteeName: names.get(r.grantee_id) ?? "Unknown user",
    visitId: r.visit_id,
    createdAt: r.created_at,
  }))
}

// visitId null = share all of my visits. Sharing twice is a no-op.
export async function addShare(granteeId: string, visitId: string | null): Promise<void> {
  const { supabase, user } = await getUserClient()
  const { error } = await supabase
    .from("visit_shares")
    .insert({ owner_id: user.id, grantee_id: granteeId, visit_id: visitId })
  if (error && error.code !== "23505") throw new Error(error.message)
}

export async function revokeShare(shareId: string): Promise<void> {
  const { supabase, user } = await getUserClient()
  const { error } = await supabase.from("visit_shares").delete().eq("id", shareId).eq("owner_id", user.id)
  if (error) throw new Error(error.message)
}
