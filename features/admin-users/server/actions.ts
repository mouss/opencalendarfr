"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db/client";
import { user } from "@/db/schema";
import { deleteAccount } from "@/features/account/server/service";
import { sendBookingEmails } from "@/features/bookings/server/send";
import { invalidatePublicContext } from "@/features/bookings/server/public-context";
import { getIntegrationDeps } from "@/features/calendars/server/runtime";
import { syncCancelled } from "@/features/calendars/server/sync";
import type { ActionState } from "@/lib/actions";
import { requireAdminAction } from "@/lib/auth/session";
import { errorSummary, logger } from "@/lib/logger";
import { type AdminActionResult, prepareUserDeletion, setUserDisabled, setUserRole } from "./service";

const FORBIDDEN: ActionState = { status: "error", message: "Seuls les administrateurs de l’instance peuvent gérer les comptes." };

const REFUSALS = {
  SELF: "Vous ne pouvez pas retirer votre propre accès. Demandez à un autre administrateur.",
  LAST_ADMIN: "C’est le dernier administrateur actif. Nommez d’abord quelqu’un d’autre administrateur.",
  NOT_FOUND: "Ce compte n’existe plus.",
} as const;

const userId = z.string().min(1).max(100);
const roleInput = z.object({ userId, role: z.enum(["user", "admin"]) });
const disabledInput = z.object({ userId, disabled: z.enum(["true", "false"]).transform((v) => v === "true") });
const deleteInput = z.object({ userId, confirm: z.string().trim().toLowerCase() });

function done(result: AdminActionResult, success: string, log: Record<string, unknown>): ActionState {
  if (!result.allowed) return { status: "error", message: REFUSALS[result.reason] };
  logger.info("admin.user_updated", log);
  revalidatePath("/admin", "layout");
  invalidatePublicContext(); // disabled hosts stop taking bookings
  return { status: "success", message: success };
}

export async function setUserRoleAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdminAction();
  if (!admin) return FORBIDDEN;
  const parsed = roleInput.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", message: "Requête invalide." };
  const { userId: target, role } = parsed.data;
  const result = await setUserRole(getDb(), admin.id, target, role);
  return done(result, role === "admin" ? "Est désormais administrateur." : "N’est plus administrateur.", { action: role === "admin" ? "promote" : "demote", targetId: target, actorId: admin.id });
}

export async function setUserDisabledAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdminAction();
  if (!admin) return FORBIDDEN;
  const parsed = disabledInput.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", message: "Requête invalide." };
  const { userId: target, disabled } = parsed.data;
  const result = await setUserDisabled(getDb(), admin.id, target, disabled);
  return done(result, disabled ? "Compte désactivé et déconnecté." : "Compte réactivé.", { action: disabled ? "disable" : "enable", targetId: target, actorId: admin.id });
}

/** Deletes someone else's account (ADM-009), cancelling their bookings like a self-deletion (ADM-006). */
export async function deleteUserAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdminAction();
  if (!admin) return FORBIDDEN;
  const parsed = deleteInput.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", message: "Requête invalide." };
  const db = getDb();
  const { userId: target, confirm } = parsed.data;
  const [row] = await db.select({ email: user.email }).from(user).where(eq(user.id, target));
  if (!row) return { status: "error", message: REFUSALS.NOT_FOUND };
  if (confirm !== row.email.toLowerCase()) {
    return { status: "error", message: "Saisissez exactement l’adresse e-mail du compte pour confirmer.", fieldErrors: { confirm: "Ne correspond pas" } };
  }
  const prepared = await prepareUserDeletion(db, admin.id, target);
  if (!prepared.allowed) return { status: "error", message: REFUSALS[prepared.reason] };
  let cancelled;
  try {
    cancelled = await deleteAccount(db, target, Date.now(), (bookingId) => syncCancelled(getIntegrationDeps(), bookingId));
  } catch (error) {
    // The account is already disabled and signed out; deleting again retries the rest.
    logger.error("admin.user_delete_failed", { targetId: target, actorId: admin.id, ...errorSummary(error) });
    revalidatePath("/admin", "layout");
    return { status: "error", message: "Le compte a été désactivé, mais sa suppression a échoué. Réessayez de le supprimer." };
  }
  for (const details of cancelled) await sendBookingEmails({ kind: "cancelled", details, skipHost: true });
  return done({ allowed: true }, "Compte supprimé.", { action: "delete", targetId: target, actorId: admin.id, cancelledBookings: cancelled.length });
}
