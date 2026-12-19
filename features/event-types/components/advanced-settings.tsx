"use client";

import { FormField } from "@/components/form-field";
import { Checkbox } from "@/components/ui/checkbox";
import { Combobox, timeZoneOptions } from "@/components/ui/combobox";
import { Field, FieldContent, FieldDescription, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EVENT_NAME_VARIABLES, type EventTypeFormInput } from "../schemas";

type Props = {
  form: EventTypeFormInput;
  set: (patch: Partial<EventTypeFormInput>) => void;
  errors: Partial<Record<string, string>>;
  timeZones: readonly string[];
};

type Limits = NonNullable<EventTypeFormInput["bookingLimits"]>;
const PERIODS = [
  ["day", "par jour"],
  ["week", "par semaine"],
  ["month", "par mois"],
  ["year", "par an"],
] as const;

const numOrNull = (value: string) => (value === "" ? null : Number(value));

/** Radix SelectItem values must be non-empty; stands in for "Off". */
const OFF = "__off";

function Check({
  id,
  label,
  checked,
  onChange,
  hint,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  hint?: string;
}) {
  return (
    <Field orientation="horizontal">
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={(v) => onChange(v === true)}
        aria-describedby={hint ? `${id}-hint` : undefined}
      />
      <FieldContent>
        <FieldLabel htmlFor={id} className="font-normal">
          {label}
        </FieldLabel>
        {hint && (
          <FieldDescription id={`${id}-hint`} className="text-xs">
            {hint}
          </FieldDescription>
        )}
      </FieldContent>
    </Field>
  );
}

function LimitsFields({
  idPrefix,
  legend,
  unit,
  value,
  onChange,
}: {
  idPrefix: string;
  legend: string;
  unit: string;
  value: Limits;
  onChange: (v: Limits) => void;
}) {
  return (
    <FieldSet className="grid gap-3 sm:grid-cols-4">
      <FieldLegend variant="label" className="sm:col-span-4">
        {legend}
      </FieldLegend>
      {PERIODS.map(([period, label]) => (
        <FormField key={period} label={`${unit} ${label}`} htmlFor={`${idPrefix}-${period}`}>
          <Input
            id={`${idPrefix}-${period}`}
            type="number"
            min={1}
            value={value[period] ?? ""}
            onChange={(e) => {
              const { [period]: _drop, ...rest } = value;
              onChange(e.target.value === "" ? rest : { ...rest, [period]: Number(e.target.value) });
            }}
          />
        </FormField>
      ))}
    </FieldSet>
  );
}

/**
 * M3 event type options: confirmation (EVT-011), seats (EVT-012), recurring (EVT-013), limits
 * (EVT-010), single-use links only (EVT-015), redirect (EVT-016) and booking policies (EVT-017).
 */
export function AdvancedSettings({ form, set, errors, timeZones, team }: Props & { team?: boolean }) {
  return (
    <section className="flex flex-col gap-5">
      <h2 className="font-medium">Paramètres avancés</h2>

      <div className="flex flex-col gap-2">
        <Check
          id="requiresConfirmation"
          label="Confirmation requise"
          hint="Les nouvelles réservations attendent votre acceptation."
          checked={Boolean(form.requiresConfirmation)}
          onChange={(v) => set({ requiresConfirmation: v })}
        />
        {form.requiresConfirmation && (
          <FormField
            label="Uniquement si la réservation commence dans (heures)"
            htmlFor="confirmationThreshold"
            hint="Laissez vide pour toujours demander confirmation."
            error={errors.confirmationThresholdMinutes}
          >
            <Input
              id="confirmationThreshold"
              type="number"
              min={1}
              className="w-40"
              value={form.confirmationThresholdMinutes ? form.confirmationThresholdMinutes / 60 : ""}
              onChange={(e) =>
                set({
                  confirmationThresholdMinutes: e.target.value === "" ? null : Math.round(Number(e.target.value) * 60),
                })
              }
            />
          </FormField>
        )}
      </div>

      {!team && (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField
              label="Places par créneau"
              htmlFor="seatsPerSlot"
              hint="Pour les événements de groupe : plusieurs personnes réservent le même horaire. Laissez vide pour un rendez-vous individuel."
              error={errors.seatsPerSlot}
            >
              <Input
                id="seatsPerSlot"
                type="number"
                min={1}
                max={1000}
                value={form.seatsPerSlot ?? ""}
                onChange={(e) => set({ seatsPerSlot: numOrNull(e.target.value) })}
              />
            </FormField>
            {form.seatsPerSlot ? (
              <div className="flex items-end pb-2">
                <Check
                  id="seatsShowAttendees"
                  label="Les participants peuvent se voir"
                  checked={Boolean(form.seatsShowAttendees)}
                  onChange={(v) => set({ seatsShowAttendees: v })}
                />
              </div>
            ) : null}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Réservations récurrentes" htmlFor="recurringFrequency" error={errors.recurringFrequency}>
              <Select
                value={form.recurringFrequency ?? OFF}
                onValueChange={(value) => {
                  const v = value === OFF ? null : (value as "weekly" | "monthly");
                  set({ recurringFrequency: v, recurringMaxCount: v ? (form.recurringMaxCount ?? 4) : null });
                }}
              >
                <SelectTrigger id="recurringFrequency" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={OFF}>Désactivé</SelectItem>
                  <SelectItem value="weekly">Les invités peuvent réserver des répétitions hebdomadaires</SelectItem>
                  <SelectItem value="monthly">Les invités peuvent réserver des répétitions mensuelles</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
            {form.recurringFrequency && (
              <FormField label="Nombre maximal d’occurrences" htmlFor="recurringMaxCount" error={errors.recurringMaxCount}>
                <Input
                  id="recurringMaxCount"
                  type="number"
                  min={2}
                  max={52}
                  value={form.recurringMaxCount ?? ""}
                  onChange={(e) => set({ recurringMaxCount: numOrNull(e.target.value) })}
                />
              </FormField>
            )}
          </div>
        </>
      )}

      <LimitsFields
        idPrefix="limit-bookings"
        legend="Limiter la fréquence de réservation"
        unit="Réservations"
        value={form.bookingLimits ?? {}}
        onChange={(v) => set({ bookingLimits: v })}
      />
      <LimitsFields
        idPrefix="limit-minutes"
        legend="Limiter le temps total réservé"
        unit="Minutes"
        value={form.durationLimits ?? {}}
        onChange={(v) => set({ durationLimits: v })}
      />

      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-medium">Politiques de réservation</h3>
        <Check
          id="disableCancelling"
          label="Les invités ne peuvent pas annuler en ligne"
          checked={Boolean(form.disableCancelling)}
          onChange={(v) => set({ disableCancelling: v })}
        />
        <Check
          id="disableRescheduling"
          label="Les invités ne peuvent pas reprogrammer en ligne"
          checked={Boolean(form.disableRescheduling)}
          onChange={(v) => set({ disableRescheduling: v })}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField
            label="Aucune modification autonome dans les (heures avant le début)"
            htmlFor="cancelCutoff"
            error={errors.cancelCutoffMinutes}
          >
            <Input
              id="cancelCutoff"
              type="number"
              min={1}
              value={form.cancelCutoffMinutes ? form.cancelCutoffMinutes / 60 : ""}
              onChange={(e) =>
                set({ cancelCutoffMinutes: e.target.value === "" ? null : Math.round(Number(e.target.value) * 60) })
              }
            />
          </FormField>
          <FormField
            label="Toujours afficher les horaires en"
            htmlFor="lockTimeZone"
            hint="Laissez vide pour utiliser le fuseau horaire de l’invité."
            error={errors.lockTimeZone}
          >
            <Combobox
              id="lockTimeZone"
              options={[{ value: "", label: "Fuseau horaire de l’invité" }, ...timeZoneOptions(timeZones)]}
              value={form.lockTimeZone ?? ""}
              onValueChange={(value) => set({ lockTimeZone: value || null })}
              searchPlaceholder="Rechercher des fuseaux horaires…"
              aria-invalid={errors.lockTimeZone ? true : undefined}
            />
          </FormField>
        </div>
        <FormField
          label="Nom de l’événement dans les calendriers"
          htmlFor="eventNameTemplate"
          hint={`Variables : ${EVENT_NAME_VARIABLES.join(" ")}. Laissez vide pour « {event} entre {host} et {attendee} ».`}
          error={errors.eventNameTemplate}
        >
          <Input
            id="eventNameTemplate"
            maxLength={200}
            value={form.eventNameTemplate ?? ""}
            onChange={(e) => set({ eventNameTemplate: e.target.value || null })}
          />
        </FormField>
      </div>

      <div className="flex flex-col gap-3">
        <FormField
          label="Après la réservation, rediriger vers"
          htmlFor="redirectUrl"
          hint="Une page https:// de votre choix à la place de la page de confirmation."
          error={errors.redirectUrl}
        >
          <Input
            id="redirectUrl"
            type="url"
            value={form.redirectUrl ?? ""}
            onChange={(e) => set({ redirectUrl: e.target.value || null })}
          />
        </FormField>
        {form.redirectUrl && (
          <Check
            id="redirectForwardParams"
            label="Ajouter les détails de la réservation à l’URL de redirection"
            hint="uid, title, start, end, status, type, name et email comme paramètres de requête."
            checked={Boolean(form.redirectForwardParams)}
            onChange={(v) => set({ redirectForwardParams: v })}
          />
        )}
      </div>

      {!team && (
        <Check
          id="linkOnly"
          label="Réservable uniquement avec un lien à usage unique"
          hint="Créez les liens ci-dessous après l’enregistrement. Chaque lien ne peut servir qu’une fois."
          checked={Boolean(form.linkOnly)}
          onChange={(v) => set({ linkOnly: v })}
        />
      )}
    </section>
  );
}
