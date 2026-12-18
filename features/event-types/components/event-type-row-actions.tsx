"use client";

import { ArrowDown, ArrowUp, Code2, Copy as DuplicateIcon, Ellipsis, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useOptimistic, useRef, useState, useTransition } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { CopyButton } from "@/features/dashboard/components/copy-button";
import { EmbedDialog } from "@/features/embed/components/embed-dialog";
import type { EmbedTarget } from "@/features/embed/target";
import {
  deleteEventTypeAction,
  duplicateEventTypeAction,
  moveEventTypeAction,
  toggleEventTypeAction,
} from "../server/actions";

const iconButton = "size-11 rounded-md text-muted-foreground md:size-9";

/** The row's on/off switch: flips at once, then the server action confirms it. */
export function EventTypeSwitch({ id, title, enabled }: { id: string; title: string; enabled: boolean }) {
  const [optimistic, setOptimistic] = useOptimistic(enabled);
  const [pending, startTransition] = useTransition();
  return (
    <span className="flex h-11 items-center md:h-9">
      <Switch
        checked={optimistic}
        disabled={pending}
        aria-label={`${title} peut être réservé`}
        onCheckedChange={(checked) =>
          startTransition(async () => {
            setOptimistic(checked);
            await toggleEventTypeAction(id, checked);
          })
        }
      />
    </span>
  );
}

/** Copy link and the "…" menu: edit, embed, duplicate, reorder, delete (with confirmation). */
export function EventTypeRowMenu({
  id,
  title,
  url,
  embed,
  appUrl,
  first,
  last,
}: {
  id: string;
  title: string;
  url: string | null;
  /** Null hides "Embed" (no username yet). */
  embed: EmbedTarget | null;
  appUrl: string;
  first: boolean;
  last: boolean;
}) {
  const [confirming, setConfirming] = useState(false);
  const [embedding, setEmbedding] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const [pending, startTransition] = useTransition();
  const run = (action: () => Promise<void>) => startTransition(action);

  return (
    <div className="flex items-center gap-0.5">
      {url ? (
        <CopyButton
          value={url}
          variant="ghost"
          size="icon"
          aria-label={`Copier le lien vers ${title}`}
          className={iconButton}
        />
      ) : (
        <span aria-hidden className="size-11 md:size-9" />
      )}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button
            ref={menuButton}
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Plus d’actions pour ${title}`}
            disabled={pending}
            className={iconButton}
          >
            <Ellipsis aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem asChild>
            <Link href={`/event-types/${id}`}>
              <Pencil aria-hidden />
              Modifier
            </Link>
          </DropdownMenuItem>
          {embed && (
            <DropdownMenuItem onSelect={() => setEmbedding(true)}>
              <Code2 aria-hidden />
              Intégrer
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={() => run(() => duplicateEventTypeAction(id))}>
            <DuplicateIcon aria-hidden />
            Dupliquer
          </DropdownMenuItem>
          <DropdownMenuItem disabled={first} onSelect={() => run(() => moveEventTypeAction(id, "up"))}>
            <ArrowUp aria-hidden />
            Monter
          </DropdownMenuItem>
          <DropdownMenuItem disabled={last} onSelect={() => run(() => moveEventTypeAction(id, "down"))}>
            <ArrowDown aria-hidden />
            Descendre
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => setConfirming(true)}>
            <Trash2 aria-hidden />
            Supprimer
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {embed && (
        <EmbedDialog
          target={embed}
          appUrl={appUrl}
          open={embedding}
          onOpenChange={setEmbedding}
          returnFocusRef={menuButton}
        />
      )}
      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer « {title} » ?</AlertDialogTitle>
            <AlertDialogDescription>
              Son lien de réservation cesse de fonctionner et cette action est irréversible. Un type d’événement avec
              des réservations à venir ne peut pas être supprimé : désactivez-le plutôt.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => run(() => deleteEventTypeAction(id))}>
              Supprimer le type d’événement
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
