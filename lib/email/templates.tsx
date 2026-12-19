import { Body, Button, Container, Head, Heading, Hr, Html, Img, Preview, render, Text } from "@react-email/components";
import type { CSSProperties, ReactElement } from "react";
import { DEFAULT_EMAIL_BRANDING, type EmailBranding } from "@/features/instance/email-branding";
import type { CalendarPart } from "@/lib/email/transport";
import { formatDateTimeRange, timeZoneLabel } from "@/lib/format";
import type { EmailContent } from "@/lib/jobs/queues";

/**
 * Transactional email templates. Rendered by the worker from a template name + props, so job
 * payloads stay small and never contain rendered HTML.
 */

export type EmailTemplateInput = EmailContent;

export type RenderedEmail = { subject: string; html: string; text: string; calendar?: CalendarPart };

const styles = {
  body: { backgroundColor: "#f6f7f9", fontFamily: "system-ui, -apple-system, Segoe UI, sans-serif" },
  container: { backgroundColor: "#ffffff", borderRadius: 8, margin: "32px auto", maxWidth: 480, padding: 32 },
  heading: { fontSize: 20, margin: "0 0 16px" },
  text: { color: "#334155", fontSize: 14, lineHeight: "22px" },
  muted: { color: "#64748b", fontSize: 12, lineHeight: "18px" },
  logo: { height: 32, margin: "0 0 20px", width: "auto" },
};

/** Call-to-action button in the instance's email button color (ADM-011). */
const buttonStyle = (b: EmailBranding): CSSProperties => ({
  backgroundColor: b.buttonColor,
  borderRadius: 6,
  color: b.buttonTextColor,
  fontSize: 14,
  padding: "10px 18px",
});

function Layout(props: { branding: EmailBranding; preview: string; heading: string; footer?: string; children: React.ReactNode }) {
  return (
    <Html lang="fr">
      <Head />
      <Preview>{props.preview}</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          {props.branding.logoUrl ? <Img src={props.branding.logoUrl} alt={props.branding.appName} style={styles.logo} /> : null}
          <Heading style={styles.heading}>{props.heading}</Heading>
          {props.children}
          <Hr />
          <Text style={styles.muted}>{props.footer ?? props.branding.accountFooter}</Text>
        </Container>
      </Body>
    </Html>
  );
}

function ActionEmail(props: { branding: EmailBranding; preview: string; heading: string; intro: string; cta: string; url: string; note: string }) {
  return (
    <Layout branding={props.branding} preview={props.preview} heading={props.heading}>
      <Text style={styles.text}>{props.intro}</Text>
      <Button href={props.url} style={buttonStyle(props.branding)}>
        {props.cta}
      </Button>
      <Text style={styles.muted}>{props.note}</Text>
      <Text style={styles.muted}>Ou collez ce lien dans votre navigateur : {props.url}</Text>
    </Layout>
  );
}

type BookingProps = Extract<EmailContent, { template: "booking-scheduled" | "booking-cancelled" | "booking-requested" | "booking-rejected" }>["props"];

function Occurrences({ props }: { props: { occurrences?: { start: number; end: number }[]; timeZone: string; locale: string; hour12: boolean } }) {
  if (!props.occurrences?.length) return <></>;
  return (
    <Text style={styles.text}>
      <strong>{props.occurrences.length > 1 ? `Les ${props.occurrences.length} dates` : "La date"} :</strong>
      {props.occurrences.map((o) => (
        <span key={o.start}>
          <br />• {formatDateTimeRange(o.start, o.end, props)}
        </span>
      ))}
    </Text>
  );
}

function Answers({ answers }: { answers?: { label: string; value: string }[] }) {
  if (!answers?.length) return <></>;
  return (
    <Text style={styles.text}>
      {answers.map((a, i) => (
        <span key={a.label}>
          {i > 0 ? <br /> : null}
          <strong>{a.label}:</strong> {a.value}
        </span>
      ))}
    </Text>
  );
}

/** The booking facts every booking email lists. */
type BookingSummary = Pick<BookingProps, "audience" | "title" | "start" | "end" | "timeZone" | "locale" | "hour12" | "hostName" | "attendeeName" | "attendeeEmail" | "location">;

function BookingDetails({ props }: { props: BookingSummary }) {
  const when = formatDateTimeRange(props.start, props.end, props);
  const other = props.audience === "attendee" ? props.hostName : `${props.attendeeName} (${props.attendeeEmail})`;
  return (
    <>
      <Text style={styles.text}>
        <strong>Objet :</strong> {props.title}
        <br />
        <strong>Quand :</strong> {when}
        <br />
        <strong>Fuseau horaire :</strong> {timeZoneLabel(props.timeZone, props.start, props.locale)}
        <br />
        <strong>{props.audience === "attendee" ? "Hôte" : "Invité"} :</strong> {other}
        {props.location ? (
          <>
            <br />
            <strong>Lieu :</strong> {props.location}
          </>
        ) : null}
      </Text>
    </>
  );
}

function build(input: EmailTemplateInput, b: EmailBranding): { subject: string; element: ReactElement; calendar?: CalendarPart } {
  const button = buttonStyle(b);
  const BOOKING_FOOTER = b.bookingFooter;
  switch (input.template) {
    case "verify-email":
      return {
        subject: "Vérifiez votre adresse e-mail",
        element: (
          <ActionEmail
            branding={b}
            preview={`Confirmez votre e-mail pour terminer la configuration de ${b.appName}`}
            heading={`Bienvenue, ${input.props.name}`}
            intro="Confirmez votre adresse e-mail pour terminer la configuration de votre compte."
            cta="Vérifier l’e-mail"
            url={input.props.url}
            note="Ce lien expire dans 24 heures."
          />
        ),
      };
    case "reset-password":
      return {
        subject: "Réinitialiser votre mot de passe",
        element: (
          <ActionEmail
            branding={b}
            preview={`Réinitialiser votre mot de passe ${b.appName}`}
            heading={`Bonjour ${input.props.name}`}
            intro="Nous avons reçu une demande de réinitialisation de votre mot de passe."
            cta="Réinitialiser le mot de passe"
            url={input.props.url}
            note="Ce lien peut être utilisé une seule fois et expire dans 60 minutes."
          />
        ),
      };
    case "booking-scheduled": {
      const p = input.props;
      const verb = p.rescheduled ? "Réservation reprogrammée" : p.reassigned ? "Réservation mise à jour" : "Réservation confirmée";
      const subject = `${verb} : ${p.title} — ${formatDateTimeRange(p.start, p.end, p)}`;
      const heading = p.rescheduled ? "Votre réunion a été reprogrammée" : p.reassigned ? `Votre réunion est maintenant avec ${p.hostName}` : p.accepted ? "Votre réservation a été confirmée" : p.occurrences?.length ? "Votre réunion récurrente est réservée" : "Votre réunion est réservée";
      return {
        subject,
        calendar: p.ics,
        element: (
          <Layout branding={b} preview={subject} heading={heading} footer={BOOKING_FOOTER}>
            <BookingDetails props={p} />
            <Occurrences props={p} />
            <Answers answers={p.answers} />
            {p.notes ? <Text style={styles.text}>Remarques : {p.notes}</Text> : <></>}
            <Button href={p.manageUrl} style={button}>
              {p.audience === "attendee" ? "Reprogrammer ou annuler" : `Voir dans ${b.appName}`}
            </Button>
            <Text style={styles.muted}>L’invitation de calendrier est jointe.</Text>
          </Layout>
        ),
      };
    }
    case "booking-cancelled": {
      const p = input.props;
      const subject = `Annulée : ${p.title} — ${formatDateTimeRange(p.start, p.end, p)}`;
      const by = p.cancelledBy === "host" ? p.hostName : p.cancelledBy === "attendee" ? p.attendeeName : b.appName;
      return {
        subject,
        calendar: p.ics,
        element: (
          <Layout branding={b} preview={subject} heading="Cette réunion a été annulée" footer={BOOKING_FOOTER}>
            <BookingDetails props={p} />
            <Text style={styles.text}>
              Annulée par {by}.{p.reason ? ` Motif : ${p.reason}` : ""}
            </Text>
            {p.rebookUrl ? (
              <Button href={p.rebookUrl} style={button}>
                Choisir un nouveau créneau
              </Button>
            ) : (
              <></>
            )}
          </Layout>
        ),
      };
    }
    case "booking-requested": {
      const p = input.props;
      const host = p.audience === "host";
      const subject = `${host ? "Nouvelle demande de réservation" : "Demande de réservation envoyée"} : ${p.title} — ${formatDateTimeRange(p.start, p.end, p)}`;
      return {
        subject,
        element: (
          <Layout branding={b} preview={subject} heading={host ? "Quelqu’un souhaite réserver avec vous" : "Votre demande a été envoyée"} footer={BOOKING_FOOTER}>
            <BookingDetails props={p} />
            <Occurrences props={p} />
            <Answers answers={p.answers} />
            {p.notes ? <Text style={styles.text}>Remarques : {p.notes}</Text> : <></>}
            {host && p.acceptUrl && p.rejectUrl ? (
              <Text style={styles.text}>
                <Button href={p.acceptUrl} style={button}>
                  Accepter
                </Button>{" "}
                <Button href={p.rejectUrl} style={{ ...button, backgroundColor: "#b91c1c", color: "#ffffff" }}>
                  Refuser
                </Button>
              </Text>
            ) : (
              <Text style={styles.text}>{p.hostName} doit confirmer cette réservation. Vous recevrez un e-mail avec l’invitation de calendrier dès que ce sera fait.</Text>
            )}
            <Button href={p.manageUrl} style={button}>
              {host ? "Ouvrir vos réservations" : "Voir ou annuler la demande"}
            </Button>
          </Layout>
        ),
      };
    }
    case "booking-rejected": {
      const p = input.props;
      const subject = `Refusée : ${p.title} — ${formatDateTimeRange(p.start, p.end, p)}`;
      return {
        subject,
        element: (
          <Layout branding={b} preview={subject} heading="Votre demande de réservation a été refusée" footer={BOOKING_FOOTER}>
            <BookingDetails props={p} />
            <Text style={styles.text}>
              {p.hostName} n’est pas disponible sur ce créneau.{p.reason ? ` Motif : ${p.reason}` : ""}
            </Text>
            {p.rebookUrl ? (
              <Button href={p.rebookUrl} style={button}>
                Choisir un autre créneau
              </Button>
            ) : (
              <></>
            )}
          </Layout>
        ),
      };
    }
    case "reschedule-requested": {
      const p = input.props;
      const subject = `Choisissez un nouveau créneau : ${p.title}`;
      return {
        subject,
        element: (
          <Layout branding={b} preview={subject} heading={`${p.hostName} vous demande de choisir un nouveau créneau`} footer={BOOKING_FOOTER}>
            <Text style={styles.text}>
              {p.hostName} n’est pas disponible sur le créneau ci-dessous et vous demande d’en choisir un autre. Votre réunion reste réservée à ce créneau tant que vous n’en avez pas choisi un nouveau.
            </Text>
            {p.message ? <Text style={styles.text}>Message de {p.hostName} : {p.message}</Text> : <></>}
            <BookingDetails props={p} />
            <Button href={p.rescheduleUrl} style={button}>
              Choisir un nouveau créneau
            </Button>
            <Text style={styles.muted}>
              Vous ne trouvez pas d’horaire qui vous convient ? <a href={p.manageUrl}>Voir ou annuler la réservation</a>.
            </Text>
          </Layout>
        ),
      };
    }
    case "workflow": {
      const p = input.props;
      return {
        subject: p.subject,
        element: (
          <Layout branding={b} preview={p.subject} heading={p.subject} footer={BOOKING_FOOTER}>
            {p.body.split(/\n{2,}/).map((para, i) => (
              <Text key={i} style={{ ...styles.text, whiteSpace: "pre-line" }}>
                {para}
              </Text>
            ))}
            <Button href={p.bookingUrl} style={button}>
              Voir la réservation
            </Button>
          </Layout>
        ),
      };
    }
    case "integration-error":
      return {
        subject: `Reconnectez ${input.props.provider} pour garder votre calendrier synchronisé`,
        element: (
          <ActionEmail
            branding={b}
            preview={`${input.props.provider} ne fonctionne plus`}
            heading={`Bonjour ${input.props.name}`}
            intro={`${b.appName} ne peut plus accéder à votre compte ${input.props.provider} (${input.props.account}). Tant que vous ne le reconnectez pas, les nouvelles réservations n’apparaîtront pas dans ce calendrier et ses événements ne bloqueront pas vos disponibilités.`}
            cta="Reconnecter"
            url={input.props.url}
            note="Les réservations continuent de fonctionner entre-temps."
          />
        ),
      };
    case "team-invitation": {
      const roleLabel =
        input.props.role === "member" ? "membre" : input.props.role === "admin" ? "administrateur" : input.props.role === "owner" ? "propriétaire" : input.props.role;
      return {
        subject: `${input.props.inviterName} vous a invité à rejoindre ${input.props.teamName} sur ${b.appName}`,
        element: (
          <ActionEmail
            branding={b}
            preview={`Rejoindre ${input.props.teamName}`}
            heading={`Rejoindre ${input.props.teamName}`}
            intro={`${input.props.inviterName} vous a invité à rejoindre ${input.props.teamName} en tant que ${roleLabel}. Connectez-vous avec cette adresse e-mail pour accepter ou refuser — vous êtes nouveau ? Utilisez l’option de lien de connexion par e-mail sur la page de connexion avec cette adresse pour créer votre compte.`}
            cta="Voir l’invitation"
            url={input.props.url}
            note="L’invitation expire dans 14 jours."
          />
        ),
      };
    }
    case "magic-link":
      return {
        subject: "Votre lien de connexion",
        element: (
          <ActionEmail
            branding={b}
            preview={`Se connecter à ${b.appName}`}
            heading={`Se connecter à ${b.appName}`}
            intro="Utilisez le bouton ci-dessous pour vous connecter."
            cta="Se connecter"
            url={input.props.url}
            note="Ce lien peut être utilisé une seule fois et expire dans 15 minutes."
          />
        ),
      };
  }
}

export async function renderEmail(input: EmailTemplateInput, branding: EmailBranding = DEFAULT_EMAIL_BRANDING): Promise<RenderedEmail> {
  const { subject, element, calendar } = build(input, branding);
  const [html, text] = await Promise.all([render(element), render(element, { plainText: true })]);
  return calendar ? { subject, html, text, calendar } : { subject, html, text };
}
