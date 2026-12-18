"use client";

import Link from "next/link";
import { useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { SettingsSection } from "@/features/settings/components/settings-section";
import type { ResolvedSettings } from "../defaults";
import { saveBrandingAction } from "../server/actions";
import { AdminForm, fieldsCardClass, SwitchField, TextField } from "./admin-form";

type Props = { settings: Pick<ResolvedSettings, "appName" | "description" | "hidePoweredBy" | "hideSourceLink">; sourceUrl: string };

export function BrandingForm({ settings, sourceUrl }: Props) {
  const [hideSource, setHideSource] = useState(settings.hideSourceLink);
  return (
    <AdminForm id="branding-settings" title="Image de marque" description="Le nom, le logo et le pied de page visibles sur chaque page." action={saveBrandingAction}>
      <SettingsSection id="identity" title="Identité" description="Utilisés dans les titres de page, les en-têtes et les e-mails.">
        <div className={fieldsCardClass}>
          <TextField name="appName" label="Nom de l’application" defaultValue={settings.appName} maxLength={60} required />
          <TextField
            name="description"
            label="Description"
            defaultValue={settings.description}
            maxLength={200}
            hint="Affichée pour les moteurs de recherche et les aperçus de liens. Laissez vide pour la valeur par défaut."
            multiline
          />
        </div>
      </SettingsSection>

      <SettingsSection id="footer" title="Pied de page" description="La ligne en bas des pages de réservation, de connexion et du tableau de bord.">
        <div className={fieldsCardClass}>
          <SwitchField
            name="hidePoweredBy"
            label="Masquer « Propulsé par OpenCalendar »"
            hint="Retire le texte d’attribution du pied de page."
            defaultChecked={settings.hidePoweredBy}
          />
          <SwitchField
            name="hideSourceLink"
            label="Masquer le lien vers le code source"
            hint="Le pied de page renvoie alors vers une page À propos, qui propose toujours le code source."
            defaultChecked={settings.hideSourceLink}
            onCheckedChange={setHideSource}
          />
          {hideSource && (
            <Alert>
              <AlertDescription>
                Si ce serveur exécute une version modifiée d’OpenCalendar, la licence AGPL-3.0 (article 13) exige que vous offriez
                son code source à toutes les personnes qui l’utilisent. Le lien reste sur <Link href="/about" className="underline">/about</Link> ;
                assurez-vous que SOURCE_URL pointe vers votre fork (actuellement {sourceUrl}).
              </AlertDescription>
            </Alert>
          )}
        </div>
      </SettingsSection>
    </AdminForm>
  );
}
