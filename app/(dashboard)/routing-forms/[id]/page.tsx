import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HEADER_BUTTON_CLASS, PAGE_CLASS, PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getDb } from "@/db/client";
import { CopyButton } from "@/features/dashboard/components/copy-button";
import { EmbedButton } from "@/features/embed/components/embed-dialog";
import { formTarget } from "@/features/embed/targets";
import { DeleteFormButton } from "@/features/routing-forms/components/delete-form-button";
import { RoutingFormBuilder } from "@/features/routing-forms/components/routing-form-builder";
import { saveRoutingFormAction } from "@/features/routing-forms/server/actions";
import { getManagedForm, listEventTypeOptions, RoutingError } from "@/features/routing-forms/server/service";
import { requireUser } from "@/lib/auth/session";
import { getEnv } from "@/lib/env";

export const metadata: Metadata = { title: "Modifier le formulaire de routage" };

const CARD = "gap-4 px-4 py-4 md:px-6 md:py-5";

export default async function EditRoutingFormPage({ params }: PageProps<"/routing-forms/[id]">) {
  const { id } = await params;
  const user = await requireUser();
  const db = getDb();
  const form = await getManagedForm(db, user.id, id).catch((error: unknown) => {
    if (error instanceof RoutingError) return null;
    throw error;
  });
  if (!form) notFound();
  const eventTypes = await listEventTypeOptions(db, { userId: form.ownerUserId, teamId: form.teamId });
  const key = form.teamId ?? "personal";
  const appUrl = getEnv().APP_URL;
  const publicUrl = `${appUrl}/forms/${form.id}`;
  const embed = formTarget({ id: form.id, name: form.name });
  const firstKey = form.fields[0]?.key ?? "field";

  return (
    <div className={PAGE_CLASS}>
      <div className="flex flex-col gap-2">
        <Link href="/routing-forms" className="w-fit text-sm text-muted-foreground underline-offset-4 hover:underline">
          ← Formulaires de routage
        </Link>
        <PageHeader
          title={form.name}
          description={form.disabled ? "Fermé : ce formulaire n’accepte pas de réponses." : "Accepte les réponses."}
          actions={
            <>
              <CopyButton value={publicUrl} variant="outline" className={`${HEADER_BUTTON_CLASS} bg-card`}>
                Copier le lien
              </CopyButton>
              <Button asChild variant="outline" className={`${HEADER_BUTTON_CLASS} bg-card`}>
                <Link href={`/routing-forms/${form.id}/responses`}>Voir les réponses</Link>
              </Button>
            </>
          }
        />
      </div>
      <section aria-labelledby="share-title">
        <Card className={CARD}>
          <h2 id="share-title" className="text-base font-semibold">
            Partager
          </h2>
          <div className="flex flex-col gap-1">
            <p className="text-[13px] font-medium">Lien public</p>
            <a href={publicUrl} className="font-mono text-[13px] break-all text-highlight-text underline-offset-4 hover:underline">
              {publicUrl}
            </a>
          </div>
          {embed && (
            <div className="flex flex-col items-start gap-1.5">
              <p className="text-[13px] font-medium">Intégration</p>
              <p className="text-[13px] text-muted-foreground">
                Affichez ce formulaire sur votre site en ligne, sous forme de bouton flottant ou dans une fenêtre popup.
              </p>
              <EmbedButton target={embed} appUrl={appUrl} className="h-10 rounded-md bg-card px-3.5 text-sm">
                Obtenir le code d’intégration
              </EmbedButton>
            </div>
          )}
          <div className="flex flex-col gap-1">
            <p className="text-[13px] font-medium">Routage sans interface</p>
            <p className="text-[13px] text-muted-foreground">Envoyez les réponses comme paramètres d’URL et le visiteur est redirigé immédiatement :</p>
            <pre tabIndex={0} aria-label="URL de routage sans interface" className="overflow-x-auto rounded-md bg-muted p-3 font-mono text-xs">{`${publicUrl}/route?${firstKey}=value`}</pre>
          </div>
        </Card>
      </section>
      <Card className={CARD}>
        <RoutingFormBuilder
          initial={{
            name: form.name,
            description: form.description,
            fields: form.fields,
            rules: form.rules,
            fallback: form.fallback,
            disabled: form.disabled,
          }}
          ownerKey={key}
          eventTypesByOwner={{ [key]: eventTypes }}
          action={saveRoutingFormAction.bind(null, form.id)}
        />
      </Card>
      <section aria-labelledby="delete-title">
        <Card className={CARD}>
          <div className="flex flex-col gap-1">
            <h2 id="delete-title" className="text-base font-semibold">
              Supprimer
            </h2>
            <p className="text-[13px] text-muted-foreground">Supprime le formulaire et toutes ses réponses.</p>
          </div>
          <DeleteFormButton formId={form.id} name={form.name} />
        </Card>
      </section>
    </div>
  );
}
