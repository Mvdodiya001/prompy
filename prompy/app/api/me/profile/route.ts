import { HttpError, privateJson, readJson, withAuth } from "@/lib/server/api";
import {
  BIO_MAX,
  DISPLAY_NAME_MAX,
  getOwnProfile,
  updateOwnProfile,
} from "@/lib/server/profiles";

export const GET = withAuth(async ({ session }) =>
  privateJson({ profile: await getOwnProfile(session.user) }),
);

export const PATCH = withAuth(async ({ request, session }) => {
  const body = await readJson(request);
  const input = parseProfile(body);
  if (!input) throw new HttpError(400, "Check the profile fields and try again.");
  await getOwnProfile(session.user); // make sure the row exists
  return privateJson({ profile: await updateOwnProfile(session.user.id, input) });
});

/** Accepts exactly { displayName, bio? }; clients cannot set handle or official. */
function parseProfile(body: unknown) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const { displayName, bio = "", ...rest } = body as Record<string, unknown>;
  if (Object.keys(rest).length) return null;
  if (typeof displayName !== "string" || typeof bio !== "string") return null;
  const name = displayName.trim();
  const about = bio.trim();
  if (!name || name.length > DISPLAY_NAME_MAX || about.length > BIO_MAX) return null;
  return { displayName: name, bio: about };
}
