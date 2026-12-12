import "server-only";
import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { Prisma } from "@/lib/generated/prisma/client";

export type OwnProfile = {
  handle: string;
  displayName: string;
  bio: string;
  official: boolean;
};

const select = { handle: true, displayName: true, bio: true, isOfficial: true } as const;

const toProfile = (row: {
  handle: string;
  displayName: string;
  bio: string | null;
  isOfficial: boolean;
}): OwnProfile => ({
  handle: row.handle,
  displayName: row.displayName,
  bio: row.bio ?? "",
  official: row.isOfficial,
});

export const DISPLAY_NAME_MAX = 60;
export const BIO_MAX = 280;

/** Handle base from a display name: lowercase letters, digits and underscores. */
export function handleBase(name: string) {
  const base = name
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 20)
    .replace(/_+$/g, "");
  return base.length >= 2 ? base : "creator";
}

const cleanName = (name: string) =>
  name.trim().slice(0, DISPLAY_NAME_MAX) || "Prompy creator";

/**
 * Creates the public creator profile for an account if it does not exist.
 * The handle never includes the email address. Idempotent.
 */
export async function ensureProfile(user: { id: string; name: string }) {
  const displayName = cleanName(user.name);
  for (let attempt = 0; attempt < 4; attempt++) {
    const handle = `${handleBase(displayName)}_${randomBytes(3).toString("hex")}`;
    try {
      await db.profile.upsert({
        where: { userId: user.id },
        create: { userId: user.id, handle, displayName },
        update: {},
      });
      return;
    } catch (error) {
      // Retry only when the random handle collided with another profile.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") continue;
      throw error;
    }
  }
  throw new Error("Could not allocate a unique profile handle.");
}

export async function getOwnProfile(user: { id: string; name: string }): Promise<OwnProfile> {
  let row = await db.profile.findUnique({ where: { userId: user.id }, select });
  if (!row) {
    await ensureProfile(user);
    row = await db.profile.findUniqueOrThrow({ where: { userId: user.id }, select });
  }
  return toProfile(row);
}

/** Owners may edit only presentational fields, never the official flag or handle. */
export async function updateOwnProfile(
  userId: string,
  input: { displayName: string; bio: string },
): Promise<OwnProfile> {
  const row = await db.profile.update({
    where: { userId },
    data: { displayName: input.displayName, bio: input.bio || null },
    select,
  });
  return toProfile(row);
}
