import { expect, type Page, test } from "@playwright/test";
import { configureProfile, expectAccessible, firstSlotButton, guardBrowserErrors, pickFirstAvailableDay, pickOption, signUpVerified } from "./helpers";
import { uniqueEmail, waitForEmail } from "./mailpit";

/**
 * M4 teams end to end (critical flow 7): create a team, invite a member who accepts (TEAM-001/002),
 * create a round-robin event type with weighted/prioritised hosts (TEAM-005/006), and check each
 * booking lands on the right host. Also the team availability view (TEAM-010).
 */

guardBrowserErrors();

async function book(page: Page, path: string, name: string) {
  await page.goto(path);
  await pickFirstAvailableDay(page);
  await (await firstSlotButton(page)).click();
  const email = uniqueEmail(name.toLowerCase().replace(/\W+/g, ""));
  await page.getByLabel("Votre nom").fill(name);
  await page.getByLabel("E-mail").fill(email);
  await page.getByRole("button", { name: "Confirmer la réservation" }).click();
  await expect(page.getByRole("heading", { name: "Votre réservation est confirmée" })).toBeVisible();
  return email;
}

test("round robin assigns each booking to the correct host (flow 7)", async ({ browser }) => {
  const stamp = Date.now().toString(36);
  const memberContext = await browser.newContext();
  const member = await memberContext.newPage();
  const memberEmail = await signUpVerified(member, "Rui Robin", "rrmember");

  const ownerContext = await browser.newContext();
  const owner = await ownerContext.newPage();
  await signUpVerified(owner, "Olga Owner", "rrowner");
  await configureProfile(owner, `olga${stamp}`, "UTC");

  // Team (TEAM-001)
  await owner.goto("/teams");
  await owner.getByLabel("Nom de l’équipe").fill(`Robin ${stamp}`);
  await owner.getByRole("button", { name: "Créer l’équipe" }).click();
  await expect(owner).toHaveURL(/\/teams\/[^/]+$/);
  const teamPath = new URL(owner.url()).pathname;
  const teamSlug = `robin-${stamp}`;
  await expectAccessible(owner);

  // Invitation (TEAM-002): the member accepts with their verified email.
  await owner.getByLabel("E-mail", { exact: true }).fill(memberEmail);
  await owner.getByRole("button", { name: "Envoyer l’invitation" }).click();
  await expect(owner.getByText(`Invitation envoyée à ${memberEmail}.`)).toBeVisible();
  await waitForEmail(memberEmail, /vous a invité à rejoindre Robin/);
  await member.goto("/teams");
  await member.getByRole("button", { name: `Accepter l’invitation à Robin ${stamp}` }).click();
  await expect(member).toHaveURL(new RegExp(`${teamPath}$`));

  // Round-robin event type with both hosts; the member has the higher priority (TEAM-006).
  await owner.goto(`${teamPath}/event-types/new?type=round_robin`);
  await owner.getByLabel("Titre").fill("Team intro");
  await owner.getByLabel("Préavis minimum", { exact: true }).fill("0");
  await owner.getByRole("button", { name: "Créer le type d’événement" }).click();
  await expect(owner.getByRole("heading", { name: "Team intro" })).toBeVisible();
  await owner.getByLabel("Olga Owner").check();
  await owner.getByLabel("Rui Robin").check();
  await pickOption(owner, owner.getByLabel("Priorité de Rui Robin"), "la plus haute");
  await owner.getByRole("button", { name: "Enregistrer les hôtes" }).click();
  await expect(owner.getByText("Hôtes enregistrés.")).toBeVisible();
  await expectAccessible(owner);

  // Public team page lists it (TEAM-001).
  const guestContext = await browser.newContext({ timezoneId: "UTC" });
  const guest = await guestContext.newPage();
  await guest.goto(`/team/${teamSlug}`);
  await expect(guest.getByRole("heading", { name: `Robin ${stamp}` })).toBeVisible();
  await expect(guest.getByRole("link", { name: /Team intro/ })).toBeVisible();
  await expectAccessible(guest);

  // 1st booking: tie on load → priority → Rui.
  const firstEmail = await book(guest, `/team/${teamSlug}/team-intro`, "First Guest");
  await expect(guest.getByText("Rui Robin", { exact: true })).toBeVisible();
  await expectAccessible(guest);

  // Rescheduling from the confirmation page opens the team's booking page, not the host's (BKG-009).
  const reschedule = guest.getByRole("link", { name: "Reprogrammer" });
  await expect(reschedule).toHaveAttribute("href", new RegExp(`^/team/${teamSlug}/team-intro\\?reschedule=`));
  await reschedule.click();
  await expect(guest.getByText(/Reprogrammation de votre réservation depuis le/)).toBeVisible();
  await waitForEmail(firstEmail, /^Réservation confirmée : Team intro/);
  await waitForEmail(memberEmail, /^Réservation confirmée : Team intro/);

  // 2nd booking of the same earliest slot: Rui is busy then, so Olga gets it.
  await book(guest, `/team/${teamSlug}/team-intro`, "Second Guest");
  await expect(guest.getByText("Olga Owner", { exact: true })).toBeVisible();

  // After cancelling, "Book again" also points at the team's booking page.
  await guest.getByRole("button", { name: "Annuler la réservation" }).click();
  await guest.getByRole("button", { name: "Confirmer l’annulation" }).click();
  await expect(guest.getByRole("heading", { name: "Cette réservation est annulée" })).toBeVisible();
  await expect(guest.getByRole("link", { name: "Réserver à nouveau" })).toHaveAttribute("href", `/team/${teamSlug}/team-intro`);

  // The assignment reason is on the host's dashboard; the availability view shows both members.
  await member.goto("/bookings");
  await expect(member.getByText("First Guest").first()).toBeVisible();
  // Team bookings carry the team's badge, and the team filter separates them from personal ones.
  await expect(member.getByText(`Équipe : Robin ${stamp}`).first()).toBeAttached();
  await pickOption(member, member.getByLabel("Équipe", { exact: true }), "Personnelles uniquement");
  await expect(member).toHaveURL(/team=personal/);
  await expect(member.getByText("First Guest")).toHaveCount(0);
  await pickOption(member, member.getByLabel("Équipe", { exact: true }), `Robin ${stamp}`);
  await expect(member.getByText("First Guest").first()).toBeVisible();
  await expectAccessible(member);
  await owner.goto(`${teamPath}/availability`);
  await expect(owner.getByRole("rowheader", { name: /Rui Robin/ })).toBeVisible();
  await expect(owner.getByRole("rowheader", { name: /Olga Owner/ })).toBeVisible();
  await expectAccessible(owner);

  // A new collective event type starts without hosts: both pages warn until hosts are set; "assign
  // all team members" fixes it for everyone, including people who join later.
  await owner.goto(`${teamPath}/event-types/new?type=collective`);
  await owner.getByLabel("Titre").fill("All hands");
  await owner.getByRole("button", { name: "Créer le type d’événement" }).click();
  await expect(owner.getByRole("heading", { name: "All hands" })).toBeVisible();
  await expect(owner.getByText(/Aucun hôte pour le moment, la page de réservation n’affiche donc aucun créneau/)).toBeVisible();
  await owner.goto(teamPath);
  await expect(owner.getByText("Aucun hôte · aucun créneau proposé")).toBeVisible();
  await owner.getByRole("link", { name: "All hands" }).click();
  await owner.getByRole("switch", { name: "Assigner tous les membres de l’équipe" }).click();
  await expect(owner.getByLabel("Rui Robin")).toBeChecked();
  await expect(owner.getByLabel("Rui Robin")).toBeDisabled();
  await owner.getByRole("button", { name: "Enregistrer les hôtes" }).click();
  await expect(owner.getByText("Hôtes enregistrés.")).toBeVisible();
  await expect(owner.getByText(/Aucun hôte pour le moment/)).toHaveCount(0);
  await expectAccessible(owner);
  await owner.goto(teamPath);
  await expect(owner.getByText("Aucun hôte · aucun créneau proposé")).toHaveCount(0);
  await expect(owner.getByText("Tous les membres de l’équipe")).toBeVisible();

  await Promise.all([guestContext.close(), ownerContext.close(), memberContext.close()]);
});
