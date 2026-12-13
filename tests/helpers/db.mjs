// Runs the real migrations in supabase/migrations on an in-memory Postgres
// (PGlite), with just enough of Supabase's schema stubbed for them to apply.
// No Docker, no network, never touches a real database.
import { readFileSync, readdirSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { randomUUID } from "node:crypto"
import { PGlite } from "@electric-sql/pglite"

const MIGRATIONS_DIR = fileURLToPath(new URL("../../supabase/migrations/", import.meta.url))

const SUPABASE_STUB = `
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE service_role NOLOGIN BYPASSRLS;

CREATE SCHEMA auth;
CREATE TABLE auth.users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text,
  email_confirmed_at timestamptz,
  raw_user_meta_data jsonb DEFAULT '{}'::jsonb
);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS
  $$ SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid $$;

CREATE SCHEMA storage;
CREATE TABLE storage.buckets (
  id text PRIMARY KEY, name text, public boolean DEFAULT false,
  file_size_limit bigint, allowed_mime_types text[]
);
CREATE TABLE storage.objects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bucket_id text, name text, owner uuid
);
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION storage.foldername(name text) RETURNS text[] LANGUAGE sql IMMUTABLE AS
  $$ SELECT (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;

CREATE PUBLICATION supabase_realtime;

GRANT USAGE ON SCHEMA public, auth, storage TO anon, authenticated, service_role;
GRANT ALL ON storage.objects, storage.buckets TO anon, authenticated, service_role;
-- Supabase grants everything on new public objects and relies on RLS.
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO anon, authenticated, service_role;
`

export function migrationFiles() {
  return readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith(".sql")).sort()
}

export async function createDb({ upTo } = {}) {
  const db = new PGlite()
  await db.exec(SUPABASE_STUB)
  for (const file of migrationFiles()) {
    if (upTo && file > upTo) break
    await applyMigration(db, file)
  }
  return db
}

export async function applyMigration(db, file) {
  try {
    await db.exec(readFileSync(MIGRATIONS_DIR + file, "utf8"))
  } catch (error) {
    // exec() leaves a failed explicit transaction open.
    await db.exec("ROLLBACK").catch(() => {})
    const at = error.position ? ` near: ${String(error.query).slice(error.position - 80, +error.position + 120)}` : ""
    throw new Error(`${file}: ${error.message}${error.where ? ` | ${error.where}` : ""}${at}`)
  }
}

/** Run `fn` as a signed-in user (RLS applies), or as anon when userId is null. */
export async function as(db, userId, fn) {
  await db.exec(`SELECT set_config('request.jwt.claim.sub', '${userId ?? ""}', false)`)
  await db.exec(`SET ROLE ${userId ? "authenticated" : "anon"}`)
  try {
    return await fn()
  } finally {
    await db.exec("RESET ROLE")
    await db.exec(`SELECT set_config('request.jwt.claim.sub', '', false)`)
  }
}

export async function rows(db, sql, params) {
  return (await db.query(sql, params)).rows
}

export async function one(db, sql, params) {
  return (await rows(db, sql, params))[0]
}

/** Create an auth user (the signup trigger creates the profile). */
export async function createUser(db, { role = "user", confirmed = true, name = "Test" } = {}) {
  const id = randomUUID()
  await db.query(
    `INSERT INTO auth.users (id, email, email_confirmed_at, raw_user_meta_data) VALUES ($1, $2, $3, $4)`,
    [id, `${id}@test.local`, confirmed ? new Date().toISOString() : null, JSON.stringify({ full_name: name })],
  )
  if (role !== "user") await db.query(`UPDATE profiles SET role = $2 WHERE id = $1`, [id, role])
  return id
}

export const SHIPPING = {
  full_name: "Buyer One",
  phone: "9800000000",
  address: "Baneshwor 10",
  city: "Kathmandu",
  postal_code: "44600",
  notes: "",
}
