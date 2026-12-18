"use client";

import { FormField } from "@/components/form-field";
import { Combobox, timeZoneOptions } from "@/components/ui/combobox";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { cn } from "@/lib/cn";
import type { SignupMode } from "@/lib/auth/policy";
import { DEFAULT_SETTINGS, type ResolvedSettings } from "../defaults";
import { savePlatformAction } from "../server/actions";
import { AdminForm, FIELD_CLASS, fieldsCardClass, SelectField, SwitchField, TextField } from "./admin-form";

const MODE_LABELS: Record<SignupMode, string> = { open: "Ouvert à toutes et tous", invite_only: "Sur invitation uniquement", disabled: "Fermé" };

type Props = {
  settings: ResolvedSettings;
  envSignupMode: SignupMode;
  providers: ("google" | "microsoft")[];
  timeZones: string[];
};

export function PlatformForm({ settings, envSignupMode, providers, timeZones }: Props) {
  return (
    <AdminForm id="platform-settings" title="Plateforme" description="Qui peut s’inscrire, ce que les visiteurs lisent en premier et les valeurs par défaut des nouveaux comptes." action={savePlatformAction}>
      <SettingsSection id="signup" title="Inscriptions" description="Le premier compte devient toujours l’administrateur, quel que soit le mode.">
        <div className={fieldsCardClass}>
          <SelectField
            name="signupMode"
            label="Qui peut créer un compte"
            defaultValue={settings.signupMode ?? "env"}
            options={{ env: `Valeur du serveur (${MODE_LABELS[envSignupMode]})`, ...MODE_LABELS }}
            hint="Sur invitation uniquement : les personnes invitées par une équipe peuvent rejoindre avec un lien de connexion ou OAuth."
          />
          {providers.length > 0 && (
            <div className="flex flex-col gap-4">
              {providers.includes("google") && (
                <SwitchField
                  name="oauthGoogleHidden"
                  label="Masquer « Continuer avec Google »"
                  hint="Masque uniquement le bouton ; retirez les identifiants Google du serveur pour le désactiver."
                  defaultChecked={settings.oauthGoogleHidden}
                />
              )}
              {providers.includes("microsoft") && (
                <SwitchField
                  name="oauthMicrosoftHidden"
                  label="Masquer « Continuer avec Microsoft »"
                  hint="Masque uniquement le bouton ; retirez les identifiants Microsoft du serveur pour le désactiver."
                  defaultChecked={settings.oauthMicrosoftHidden}
                />
              )}
            </div>
          )}
        </div>
      </SettingsSection>

      <SettingsSection id="texts" title="Textes" description="Texte brut ; laissez un champ vide pour utiliser la valeur par défaut.">
        <div className={fieldsCardClass}>
          <TextField name="landingHeadline" label="Titre de la page d’accueil" defaultValue={settings.landingHeadline === DEFAULT_SETTINGS.landingHeadline ? "" : settings.landingHeadline} placeholder={DEFAULT_SETTINGS.landingHeadline} maxLength={120} />
          <TextField name="landingBody" label="Texte de la page d’accueil" defaultValue={settings.landingBody === DEFAULT_SETTINGS.landingBody ? "" : settings.landingBody} placeholder={DEFAULT_SETTINGS.landingBody} maxLength={600} multiline />
          <TextField name="loginMessage" label="Message de connexion" defaultValue={settings.loginMessage ?? ""} hint="Affiché au-dessus des formulaires de connexion et de création de compte, par ex. qui contacter pour obtenir l’accès." maxLength={300} multiline />
        </div>
      </SettingsSection>

      <SettingsSection id="defaults" title="Valeurs par défaut des nouveaux comptes" description="Appliquées à la création d’un compte ; chacun peut les modifier dans ses paramètres.">
        <div className={cn(fieldsCardClass, "grid gap-4 sm:grid-cols-3")}>
          <FormField label="Fuseau horaire" htmlFor="defaultTimeZone">
            <Combobox
              id="defaultTimeZone"
              name="defaultTimeZone"
              options={[{ value: "default", label: "UTC (par défaut)" }, ...timeZoneOptions(timeZones)]}
              defaultValue={settings.defaultTimeZone ?? "default"}
              searchPlaceholder="Rechercher un fuseau horaire…"
              emptyText="Aucun fuseau horaire trouvé."
              className={FIELD_CLASS}
            />
          </FormField>
          <SelectField name="defaultWeekStart" label="La semaine commence le" defaultValue={String(settings.defaultWeekStart ?? "default")} options={[["default", "Lundi (par défaut)"], ["0", "Dimanche"], ["1", "Lundi"], ["6", "Samedi"]]} />
          <SelectField name="defaultTimeFormat" label="Format de l’heure" defaultValue={String(settings.defaultTimeFormat ?? "default")} options={[["default", "24 heures (par défaut)"], ["12", "12 heures"], ["24", "24 heures"]]} />
        </div>
      </SettingsSection>
    </AdminForm>
  );
}
