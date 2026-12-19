"use client";

import { useState } from "react";
import { SettingsSection } from "@/features/settings/components/settings-section";
import type { ResolvedSettings } from "../defaults";
import { emailFooter } from "../email-branding";
import { saveEmailAction } from "../server/actions";
import { HEX_COLOR, readableForeground } from "../theme/contrast";
import { AdminForm, ColorField, fieldsCardClass, TextField } from "./admin-form";

type Props = { settings: Pick<ResolvedSettings, "appName" | "emailFooterText" | "emailButtonColor"> };

export function EmailForm({ settings }: Props) {
  const [color, setColor] = useState(settings.emailButtonColor === "#111827" ? "" : settings.emailButtonColor);
  const button = HEX_COLOR.test(color) ? color : "#111827";
  return (
    <AdminForm id="email-settings" title="E-mails" description="Apparence des e-mails de réservation et de compte. Ils utilisent le nom de l’application et le logo définis dans Image de marque." action={saveEmailAction}>
      <SettingsSection id="email-look" title="Apparence" description="Le logo est inclus lorsqu’il est au format PNG, JPEG ou WebP (les applications de messagerie n’affichent pas le SVG).">
        <div className={fieldsCardClass}>
          <ColorField name="emailButtonColor" label="Couleur du bouton" defaultValue={color} placeholder="#111827" onValueChange={setColor} />
          <TextField
            name="emailFooterText"
            label="Texte du pied de page"
            defaultValue={settings.emailFooterText ?? ""}
            maxLength={300}
            placeholder={emailFooter({ ...settings, emailFooterText: null }, "account")}
            hint="Remplace la ligne « Envoyé par … » en bas de chaque e-mail. Laissez vide pour la valeur par défaut."
            multiline
          />
          <div className="flex flex-col items-start gap-3 rounded-md border border-border bg-[#f6f7f9] p-4 text-[#334155]" aria-label="Aperçu de l’e-mail">
            <span className="text-sm">Votre réunion est réservée.</span>
            <span className="rounded-md px-4 py-2 text-sm" style={{ backgroundColor: button, color: readableForeground(button) }}>
              Reprogrammer ou annuler
            </span>
          </div>
        </div>
      </SettingsSection>
    </AdminForm>
  );
}
