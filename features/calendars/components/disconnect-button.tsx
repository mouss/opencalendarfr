"use client";

import { useTransition } from "react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { disconnectAction } from "../server/actions";

/** Ghost "Disconnect" button with an AlertDialog confirmation. */
export function DisconnectButton({ credentialId, name }: { credentialId: string; name: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="ghost" className="h-9 rounded-md px-3 text-[13px] text-muted-foreground" aria-label={`Déconnecter ${name}`}>
          Déconnecter
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Déconnecter {name} ?</AlertDialogTitle>
          <AlertDialogDescription>Ses calendriers ne bloquent plus vos créneaux et les nouvelles réservations n’y sont plus ajoutées.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="h-10 rounded-md">Annuler</AlertDialogCancel>
          <Button
            type="button"
            disabled={pending}
            className="h-10 rounded-md bg-destructive-soft px-3.5 text-destructive hover:bg-destructive-soft/80"
            onClick={() => startTransition(() => disconnectAction(credentialId))}
          >
            {pending && <Spinner />}
            Déconnecter
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
