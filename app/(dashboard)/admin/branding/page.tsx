import type { Metadata } from "next";
import { getDb } from "@/db/client";
import { AssetUploads } from "@/features/instance/components/asset-uploads";
import { BrandingForm } from "@/features/instance/components/branding-form";
import { assetUrl } from "@/features/instance/defaults";
import { loadInstanceSettings } from "@/features/instance/server/service";
import { getEnv } from "@/lib/env";

export const metadata: Metadata = { title: "Image de marque" };

export default async function BrandingPage() {
  // Uncached: the admin sees exactly what is saved.
  const settings = await loadInstanceSettings(getDb());
  const url = (kind: Parameters<typeof assetUrl>[1]) => (settings.assets[kind] ? assetUrl(settings, kind) : null);
  return (
    <>
      <BrandingForm settings={settings} sourceUrl={getEnv().SOURCE_URL} />
      <AssetUploads
        slots={[
          { kind: "logo", label: "Logo", hint: "Remplace l’icône et le nom dans les en-têtes. Hauteur affichée d’environ 30 px.", url: url("logo") },
          { kind: "logo_dark", label: "Logo pour le mode sombre", hint: "Facultatif ; utilisé sur les fonds sombres.", url: url("logo_dark"), dark: true },
          { kind: "favicon", label: "Favicon", hint: "L’icône de l’onglet du navigateur.", url: url("favicon") },
          { kind: "apple_icon", label: "Icône d’écran d’accueil", hint: "PNG de 180 × 180 pour les écrans d’accueil iOS.", url: url("apple_icon") },
        ]}
      />
    </>
  );
}
