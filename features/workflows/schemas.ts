import { z } from "zod";

export const WORKFLOW_TRIGGERS = ["booking_created", "booking_cancelled", "booking_rescheduled", "before_start", "after_end"] as const;
export type WorkflowTrigger = (typeof WORKFLOW_TRIGGERS)[number];
export const WORKFLOW_RECIPIENTS = ["host", "attendees", "address"] as const;
export type WorkflowRecipient = (typeof WORKFLOW_RECIPIENTS)[number];

export const TRIGGER_LABELS: Record<WorkflowTrigger, string> = {
  booking_created: "Quand une réservation est confirmée",
  booking_cancelled: "Quand une réservation est annulée",
  booking_rescheduled: "Quand une réservation est reprogrammée",
  before_start: "Avant le début de l’événement",
  after_end: "Après la fin de l’événement",
};

export const RECIPIENT_LABELS: Record<WorkflowRecipient, string> = {
  host: "Moi (l’hôte)",
  attendees: "Participants",
  address: "Une adresse e-mail fixe",
};

export const isTimed = (trigger: WorkflowTrigger) => trigger === "before_start" || trigger === "after_end";

/** Template variables (NTF-005). Times are shown in each recipient's own time zone. */
export const TEMPLATE_VARIABLES = [
  "{event_name}",
  "{host_name}",
  "{attendee_name}",
  "{attendee_email}",
  "{date}",
  "{time}",
  "{end_time}",
  "{timezone}",
  "{location}",
  "{booking_url}",
  "{cancel_url}",
  "{reschedule_url}",
  "{answers}",
] as const;

export const workflowFormSchema = z
  .object({
    name: z.string().trim().min(1, "Le nom est obligatoire").max(100),
    trigger: z.enum(WORKFLOW_TRIGGERS),
    offsetMinutes: z.number().int().min(0).max(43_200),
    recipient: z.enum(WORKFLOW_RECIPIENTS),
    address: z.string().trim().toLowerCase().email("Saisissez une adresse e-mail valide").nullable(),
    subject: z.string().trim().min(1, "L’objet est obligatoire").max(200),
    body: z.string().trim().min(1, "Le message est obligatoire").max(5000),
    enabled: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.recipient === "address" && !v.address) ctx.addIssue({ code: "custom", path: ["address"], message: "Saisissez l’adresse e-mail" });
    if (isTimed(v.trigger) && v.offsetMinutes < 1) ctx.addIssue({ code: "custom", path: ["offsetMinutes"], message: "Saisissez le délai avant ou après" });
  })
  .transform((v) => ({
    ...v,
    address: v.recipient === "address" ? v.address : null,
    offsetMinutes: isTimed(v.trigger) ? v.offsetMinutes : 0,
  }));

export type WorkflowForm = z.infer<typeof workflowFormSchema>;
export type WorkflowFormInput = z.input<typeof workflowFormSchema>;

export const DEFAULT_REMINDER: WorkflowForm = {
  name: "Rappel 24 h",
  trigger: "before_start",
  offsetMinutes: 24 * 60,
  recipient: "attendees",
  address: null,
  subject: "Rappel : {event_name} le {date}",
  body: "Bonjour {attendee_name},\n\nCeci est un rappel pour {event_name} avec {host_name} le {date} à {time} ({timezone}).\n\nLieu : {location}\nDétails : {booking_url}",
  enabled: true,
};
