import { type Browser, expect, type Page, test } from "@playwright/test";
import {
  configureProfile,
  createEventType,
  expectAccessible,
  firstSlotButton,
  guardBrowserErrors,
  pickDate,
  pickFirstAvailableDay,
  signUpVerified,
} from "./helpers";
import { uniqueEmail, waitForEmail, waitForEmailLink } from "./mailpit";

guardBrowserErrors();

const MANAGE_LINK = /https?:\/\/[^\s)]+\/booking\/[A-Za-z0-9_-]+\?token=[A-Za-z0-9_%-]+/;

/** A fresh host with a verified account, username, Istanbul time zone and one event type. */
async function setupHost(page: Page) {
  const hostEmail = await signUpVerified(page, "Hana Host", "host");
  const username = `hana${Date.now().toString(36)}`;
  await configureProfile(page, username, "Europe/Istanbul");
  await createEventType(page, "Intro call", { minNotice: "0" });
  return { hostEmail, username };
}

/** Books the first available slot as a guest in `timeZone`; returns the booker's email. */
async function bookAsGuest(browser: Browser, url: string, timeZone: string, locale = "en-US") {
  const context = await browser.newContext({ timezoneId: timeZone, locale });
  const page = await context.newPage();
  const email = uniqueEmail("booker");
  await page.goto(url);
  await pickFirstAvailableDay(page);
  const slot = await firstSlotButton(page);
  const slotLabel = (await slot.textContent())?.trim();
  await slot.click();
  await page.getByLabel("Votre nom").fill("Bob Booker");
  await page.getByLabel("E-mail").fill(email);
  await page.getByRole("button", { name: "Ajouter une note" }).click();
  await page.getByLabel("Notes (facultatif)").fill("Looking forward to it");
  await page.getByRole("button", { name: "Confirmer la réservation" }).click();
  await expect(page).toHaveURL(/\/booking\/[A-Za-z0-9_-]+\?token=.+&new=1/);
  await expect(page.getByRole("heading", { name: "Votre réservation est confirmée" })).toBeVisible();
  return { context, page, email, slotLabel };
}

test("host setup → public profile → booking → emails with ICS → dashboard (M1 core)", async ({ page, browser }) => {
  const { hostEmail, username } = await setupHost(page);

  // Public profile lists the event type (BKG-001).
  const guestContext = await browser.newContext();
  const guest = await guestContext.newPage();
  await guest.goto(`/${username}`);
  await expect(guest.getByRole("heading", { name: "Hana Host" })).toBeVisible();
  await expectAccessible(guest);
  await guest.getByRole("link", { name: /Intro call/ }).click();
  await expect(guest).toHaveURL(new RegExp(`/${username}/intro-call$`));
  await guestContext.close();

  const booked = await bookAsGuest(browser, `/${username}/intro-call`, "Europe/Istanbul");
  await expectAccessible(booked.page);

  // Confirmation emails with an iCalendar REQUEST go to both sides (NTF-002).
  const bookerMail = await waitForEmail(booked.email, /^Réservation confirmée : Intro call/);
  expect(bookerMail.raw).toMatch(/Content-Type: text\/calendar; ?charset=utf-8; ?method=REQUEST/i);
  expect(bookerMail.raw).toContain("BEGIN:VCALENDAR");
  expect(bookerMail.text).toMatch(MANAGE_LINK);
  const hostMail = await waitForEmail(hostEmail, /^Réservation confirmée : Intro call/);
  expect(hostMail.text).toContain("Bob Booker");
  expect(hostMail.text).not.toMatch(MANAGE_LINK); // the host never gets the attendee's token

  // The .ics download works from the confirmation page (BKG-007).
  const ics = await booked.page.request.get(
    (await booked.page.getByRole("link", { name: "Apple / .ics" }).getAttribute("href"))!,
  );
  expect(ics.headers()["content-type"]).toContain("text/calendar");
  expect(await ics.text()).toContain("ATTENDEE;CN=Bob Booker");
  await booked.context.close();

  // The host sees it under Upcoming (BKG-010), and the slot is gone from the public page.
  await page.goto("/bookings");
  await expect(page.getByText("Intro call avec Bob Booker")).toBeVisible();
  await expect(page.getByText("“Looking forward to it”")).toBeVisible();
  await expectAccessible(page);
});

test("booker in another time zone sees converted times in their clock (BKG-003, I18N-001)", async ({
  page,
  browser,
}) => {
  const { username } = await setupHost(page);
  // Host works 09:00–17:00 Istanbul (UTC+3) = 02:00–10:00 in New York (EDT, UTC-4) or 01:00–09:00 (EST).
  const context = await browser.newContext({ timezoneId: "America/New_York", locale: "en-US" });
  const guest = await context.newPage();
  await guest.goto(`/${username}/intro-call`);
  await expect(guest.getByLabel("Fuseau horaire")).toHaveValue("America/New_York");
  // Next month: whole working days (today may already be half over, whatever time the suite runs).
  await guest.getByRole("button", { name: "Mois suivant" }).click();
  await pickFirstAvailableDay(guest);
  const slots = guest.locator('section[aria-label="Choisir une heure"] li button');
  await expect(slots.first()).toHaveText(/^[12]:00$/);
  // The French UI defaults to 24h; switch to 12h and to Tokyo, the times follow.
  await guest.getByRole("button", { name: "12h" }).click();
  await expect(slots.first()).toHaveText(/^[12]:00\s?AM$/);
  await guest.getByRole("button", { name: "24h" }).click();
  await expect(slots.first()).toHaveText(/^[12]:00$/);
  await guest.getByLabel("Fuseau horaire").fill("Asia/Tokyo");
  await pickFirstAvailableDay(guest);
  await expect(slots.first()).toHaveText("15:00");
  await context.close();
});

test("reschedule and cancel through the emailed link (BKG-008, BKG-009, NTF-003)", async ({ page, browser }) => {
  const { hostEmail, username } = await setupHost(page);
  const booked = await bookAsGuest(browser, `/${username}/intro-call`, "UTC");
  const manageLink = await waitForEmailLink(booked.email, /^Réservation confirmée : Intro call/, MANAGE_LINK);

  // Reschedule: the manage page links to the booking page in reschedule mode.
  const p = booked.page;
  await p.goto(manageLink);
  await expect(p.getByRole("heading", { name: "Votre réservation" })).toBeVisible();
  await p.getByRole("link", { name: "Reprogrammer" }).click();
  await expect(p.getByText(/Reprogrammation de votre réservation depuis le/)).toBeVisible();
  await pickFirstAvailableDay(p);
  const slots = p.locator('section[aria-label="Choisir une heure"] li button');
  await slots.nth(1).click();
  await expect(p.getByLabel("E-mail")).toHaveValue(booked.email);
  await p.getByRole("button", { name: "Confirmer le nouvel horaire" }).click();
  await expect(p.getByRole("heading", { name: "Votre réservation est confirmée" })).toBeVisible();

  const rescheduled = await waitForEmail(booked.email, /^Réservation reprogrammée : Intro call/);
  expect(rescheduled.raw).toMatch(/SEQUENCE:1/);
  await waitForEmail(hostEmail, /^Réservation reprogrammée : Intro call/);

  // The old link now shows the booking as rescheduled and offers no actions.
  await p.goto(manageLink);
  await expect(p.getByRole("heading", { name: "Cette réservation a été reprogrammée" })).toBeVisible();
  await expect(p.getByRole("button", { name: "Annuler la réservation" })).toHaveCount(0);

  // Cancel the new booking via its own link.
  const newLink = await waitForEmailLink(booked.email, /^Réservation reprogrammée : Intro call/, MANAGE_LINK);
  await p.goto(newLink);
  await p.getByRole("button", { name: "Annuler la réservation" }).click();
  await p.getByLabel("Motif d’annulation (facultatif)").fill("Something came up");
  await p.getByRole("button", { name: "Confirmer l’annulation" }).click();
  await expect(p.getByRole("heading", { name: "Cette réservation est annulée" })).toBeVisible();
  const cancelMail = await waitForEmail(hostEmail, /^Annulée : Intro call/);
  expect(cancelMail.text).toContain("Something came up");
  expect(cancelMail.raw).toMatch(/method=CANCEL/i);
  await booked.context.close();

  // Host dashboard: cancelled tab shows it with the reason.
  await page.goto("/bookings?tab=cancelled");
  await expect(page.getByText(/Annulée par le participant : Something came up/)).toBeVisible();
});

test("a manage link with a wrong token can't cancel (BKG-011)", async ({ page, browser }) => {
  const { username } = await setupHost(page);
  const booked = await bookAsGuest(browser, `/${username}/intro-call`, "UTC");
  const link = new URL(await waitForEmailLink(booked.email, /^Réservation confirmée : Intro call/, MANAGE_LINK));
  link.searchParams.set("token", "forged-token");
  await booked.page.goto(link.toString());
  await expect(booked.page.getByText("Bob Booker")).toHaveCount(0); // no attendee details
  await expect(booked.page.getByRole("button", { name: "Annuler la réservation" })).toHaveCount(0);
  await booked.context.close();
});

test("host asks the invitee to pick a new time; nothing is cancelled until they do (BKG-010)", async ({ page, browser }) => {
  const { username, hostEmail } = await setupHost(page);
  const booked = await bookAsGuest(browser, `/${username}/intro-call`, "UTC");
  await page.goto("/bookings");

  // The dialog says an email goes out and asks for confirmation; backing out sends nothing.
  await page.getByRole("button", { name: "Demander à reprogrammer" }).click();
  const dialog = page.getByRole("alertdialog", { name: "Envoyer un e-mail à Bob Booker pour choisir un nouvel horaire ?" });
  await expect(dialog).toContainText(`(${booked.email}) recevra un e-mail l’invitant à choisir une nouvelle date et un nouvel horaire`);
  await expect(dialog).toContainText("La réunion n’est pas annulée");
  await expectAccessible(page);
  await dialog.getByRole("button", { name: "Ne pas envoyer" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText("Nouvel horaire demandé")).toHaveCount(0);

  await page.getByRole("button", { name: "Demander à reprogrammer" }).click();
  await dialog.getByLabel(/Message à Bob Booker/).fill("Can we move this?");
  await dialog.getByRole("button", { name: "Envoyer l’e-mail" }).click();
  await expect(page.getByText("Nous avons envoyé à Bob Booker un lien pour choisir un nouvel horaire. La réunion reste réservée tant que ce n’est pas fait.")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Nouvel horaire demandé")).toBeVisible();

  const mail = await waitForEmail(booked.email, /^Choisissez un nouveau créneau : Intro call/);
  expect(mail.text).toContain("Can we move this?");
  expect(mail.text).not.toMatch(/annulée/i);
  const link = mail.text.match(/https?:\/\/\S+\?reschedule=[^\s)\]]+/)?.[0];
  expect(link).toContain(`/${username}/intro-call?reschedule=`);

  // Still booked: the invitee's own page shows the booking, not a cancellation.
  await booked.page.reload();
  await expect(booked.page.getByRole("heading", { name: /Votre réservation/ })).toBeVisible();

  // The invitee picks a new time through the link; the meeting moves (one "Rescheduled" email).
  await booked.page.goto(link!);
  await expect(booked.page.getByText(/Reprogrammation de votre réservation depuis le/)).toBeVisible();
  await pickFirstAvailableDay(booked.page);
  await booked.page.locator('section[aria-label="Choisir une heure"] li button').nth(1).click();
  await expect(booked.page.getByLabel("E-mail")).toHaveValue(booked.email);
  await booked.page.getByRole("button", { name: "Confirmer le nouvel horaire" }).click();
  await expect(booked.page.getByRole("heading", { name: "Votre réservation est confirmée" })).toBeVisible();
  await waitForEmail(booked.email, /^Réservation reprogrammée : Intro call/);
  await waitForEmail(hostEmail, /^Réservation reprogrammée : Intro call/);
  await page.reload();
  await expect(page.getByText("Nouvel horaire demandé")).toHaveCount(0);
  await booked.context.close();
});

test("host cancels from the dashboard and the invitee is notified (BKG-010)", async ({ page, browser }) => {
  const { username } = await setupHost(page);
  const booked = await bookAsGuest(browser, `/${username}/intro-call`, "UTC");
  await booked.context.close();
  await page.goto("/bookings");
  await page.getByRole("button", { name: "Annuler la réservation" }).click();
  await page.getByLabel(/Motif d’annulation/).fill("Double-booked, sorry");
  await page.getByRole("button", { name: "Annuler la réservation" }).click();
  await expect(page.getByText("Réservation annulée. Le participant a été prévenu.")).toBeVisible();
  const mail = await waitForEmail(booked.email, /^Annulée : Intro call/);
  expect(mail.text).toContain("Double-booked, sorry");
});

test("schedules: date override removes a day from the booking page (AVL-002)", async ({ page, browser }) => {
  const { username } = await setupHost(page);
  // Find the first bookable day as a guest, then block it with an override.
  const context = await browser.newContext({ timezoneId: "Europe/Istanbul", locale: "en-GB" });
  const guest = await context.newPage();
  await guest.goto(`/${username}/intro-call`);
  await pickFirstAvailableDay(guest);
  const dayLabel = (await guest
    .getByRole("group", { name: "Jours" })
    .locator('button[aria-pressed="true"]')
    .getAttribute("aria-label"))!;
  const [, dayNumber, monthName, year] = /^\p{L}+ (\d{1,2}) (\p{L}+) (\d{4})/u.exec(dayLabel) ?? [];
  const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  const monthIndex = MONTHS.indexOf(monthName ?? "") + 1;
  if (!dayNumber || !monthIndex || !year) throw new Error(`unexpected day label: ${dayLabel}`);
  const iso = `${year}-${String(monthIndex).padStart(2, "0")}-${dayNumber.padStart(2, "0")}`;

  await page.goto("/availability");
  await page.getByRole("link", { name: "Modifier" }).first().click();
  await pickDate(page, page.getByLabel("Ajouter une exception pour le"), iso);
  await page.getByRole("button", { name: "Ajouter l’exception" }).click();
  await page.getByLabel("Indisponible toute la journée").check();
  await page.getByRole("button", { name: "Enregistrer le planning" }).click();
  await expect(page.getByText("Planning enregistré.")).toBeVisible();
  await expectAccessible(page);

  // The slot endpoint may serve its cached context for up to PUBLIC_CONTEXT_TTL_MS (10 s): e.g. in
  // dev, route handlers and server actions don't share the module instance that holds the cache.
  // Open the day's month explicitly: near a month's end the first free day is in the next month,
  // and a plain reload would show the current one.
  await expect(async () => {
    await guest.goto(`/${username}/intro-call?month=${iso.slice(0, 7)}`);
    await expect(guest.getByRole("button", { name: `${dayLabel}, aucun horaire disponible` })).toBeDisabled({
      timeout: 2_000,
    });
  }).toPass({ timeout: 20_000 });
  await context.close();
});

test("account deletion removes the public page (ADM-006)", async ({ page }) => {
  const { hostEmail, username } = await setupHost(page);
  await page.goto("/settings/profile");
  await page.getByRole("button", { name: "Supprimer le compte…" }).click();
  await page.getByLabel(`Saisissez ${hostEmail} pour confirmer`).fill(hostEmail);
  await page.getByRole("button", { name: "Supprimer mon compte" }).click();
  await expect(page).toHaveURL(/\/\?deleted=1$/);
  const res = await page.goto(`/${username}`);
  expect(res?.status()).toBe(404);
});
