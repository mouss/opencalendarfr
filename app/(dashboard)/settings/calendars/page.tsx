import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PAGE_CLASS, PageHeader } from "@/components/page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { getDb } from "@/db/client";
import { CalendarAccounts } from "@/features/calendars/components/calendar-accounts";
import { ConnectMenu, ConnectProvider, ConnectStatus, ConnectTiles } from "@/features/calendars/components/connect-section";
import { calendarsSummary } from "@/features/calendars/components/display";
import { listConnections } from "@/features/calendars/server/connections";
import { requireUser } from "@/lib/auth/session";
import { getEnv } from "@/lib/env";
import { listProviders } from "@/lib/integrations/registry";

export const metadata: Metadata = { title: "Calendriers" };

const ERRORS: Record<string, string> = {
  denied: "La connexion n’a pas été autorisée. Réessayez et acceptez les autorisations demandées.",
  state: "La connexion a pris trop de temps ou provient d’une autre session. Veuillez réessayer.",
  not_configured: "Ce fournisseur n’est pas configuré sur cette instance.",
  connect_failed: "La connexion a échoué. Veuillez réessayer.",
  unknown_provider: "Fournisseur inconnu.",
};

const OAUTH_MARKS: Record<string, string> = { google: "G", microsoft: "Ms", zoom: "Zm" };

function SummaryTile({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 rounded-[12px] border border-border bg-card px-4 py-3.5 md:px-5 md:py-4">
      <span className="text-[13px] text-muted-foreground">{label}</span>
      <span className="flex min-w-0 items-center gap-2 text-[15px] font-semibold">{children}</span>
    </div>
  );
}

export default async function CalendarsPage({ searchParams }: PageProps<"/settings/calendars">) {
  const user = await requireUser();
  const env = getEnv();
  const params = await searchParams;
  const connections = await listConnections(getDb(), user.id);
  const oauthProviders = listProviders(env).filter(({ provider }) => provider.auth === "oauth2");
  const isAdmin = user.role === "admin";
  const summary = calendarsSummary(connections);
  const oauthTiles = oauthProviders
    .filter(({ configured }) => configured)
    .map(({ provider }) => ({ id: provider.id, name: provider.name, mark: OAUTH_MARKS[provider.id] ?? provider.name.slice(0, 2) }));

  return (
    <ConnectProvider>
      <div className={PAGE_CLASS}>
        <PageHeader
          title="Calendriers"
          description="Les périodes occupées de ces calendriers bloquent vos créneaux, et les nouvelles réservations sont écrites dans l’un d’eux."
          actions={<ConnectMenu oauth={oauthTiles} />}
        />
        {typeof params.connected === "string" && (
          <Alert variant="success">
            <AlertDescription>Connecté.</AlertDescription>
          </Alert>
        )}
        {typeof params.error === "string" && (
          <Alert variant="destructive">
            <AlertDescription>{ERRORS[params.error] ?? "Une erreur s’est produite."}</AlertDescription>
          </Alert>
        )}
        <ConnectStatus />

        {connections.length === 0 ? (
          <div className="rounded-[12px] border border-border bg-card p-5 text-sm text-muted-foreground">
            Aucun calendrier connecté pour le moment. Connectez-en un ci-dessous pour que ses périodes occupées bloquent vos créneaux.
          </div>
        ) : (
          <>
            <section aria-label="Résumé" className="grid gap-2.5 sm:grid-cols-3 md:gap-4">
              <SummaryTile label="Vérifiés pour les conflits">
                {summary.checked} {summary.checked > 1 ? "calendriers" : "calendrier"}
              </SummaryTile>
              <SummaryTile label="Nouvelles réservations vers">
                {summary.destination ? <span className="truncate">{summary.destination}</span> : <span className="text-muted-foreground">Non défini</span>}
              </SummaryTile>
              <SummaryTile label="Connexions">
                {summary.connections}
                {summary.needsAttention > 0 && <Badge variant="warning">{summary.needsAttention} à vérifier</Badge>}
              </SummaryTile>
            </section>
            <CalendarAccounts connections={connections} oauthProviders={oauthProviders.map(({ provider }) => provider.id)} />
          </>
        )}

        <section id="connect" aria-labelledby="connect-title" className="flex scroll-mt-6 flex-col gap-3">
          <h2 id="connect-title" className="text-base font-semibold">
            {connections.length === 0 ? "Connecter un calendrier" : "Connecter un autre calendrier"}
          </h2>
          <ConnectTiles oauth={oauthTiles} />
          {isAdmin &&
            oauthProviders
              .filter(({ configured }) => !configured)
              .map(({ provider }) => (
                <p key={provider.id} className="text-xs text-muted-foreground">
                  <strong>{provider.name}</strong> est masqué car il n’est pas configuré. {provider.configureHint}
                </p>
              ))}
        </section>
      </div>
    </ConnectProvider>
  );
}
