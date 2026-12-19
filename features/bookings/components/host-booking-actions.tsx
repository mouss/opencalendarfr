"use client";

import { useActionState, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { type ActionState, idle } from "@/lib/actions";
import { cn } from "@/lib/cn";
import { hostCancelAction, requestRescheduleAction } from "../server/host-actions";

/** The design's small row button: 36px (44px touch target on phones). */
const rowButton = "h-11 rounded-md px-3.5 text-sm md:h-9 md:text-[13px]";

type Invitee = { name: string; email: string };

/**
 * Asks the invitee to pick a new time (BKG-010). Says plainly that an email goes out and that the
 * meeting is not cancelled, and only sends after the host confirms in the dialog.
 */
function RequestReschedule({ bookingId, invitee, onSent }: { bookingId: string; invitee: Invitee; onSent: (message: string) => void }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<ActionState, FormData>(async (prev, formData) => {
    const result = await requestRescheduleAction(prev, formData);
    if (result.status === "success") {
      setOpen(false);
      onSent(result.message ?? "");
    }
    return result;
  }, idle);
  const inputId = `reschedule-message-${bookingId}`;
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="outline" className={cn(rowButton, "bg-card")}>
          Demander à reprogrammer
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Envoyer un e-mail à {invitee.name} pour choisir un nouvel horaire ?</AlertDialogTitle>
          <AlertDialogDescription>
            {invitee.name} ({invitee.email}) recevra un e-mail l’invitant à choisir une nouvelle date et un nouvel horaire pour
            cette réunion, avec un lien pour le faire. La réunion n’est pas annulée : elle reste réservée à son horaire actuel
            jusqu’à ce que la personne en choisisse un nouveau, puis elle est déplacée et tout le monde reçoit l’invitation mise
            à jour.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <form action={action} className="flex flex-col gap-4">
          <input type="hidden" name="bookingId" value={bookingId} />
          <div className="flex flex-col gap-2">
            <Label htmlFor={inputId}>Message à {invitee.name} (facultatif, inclus dans l’e-mail)</Label>
            <Input id={inputId} name="reason" maxLength={500} placeholder="ex. Un imprévu de mon côté, désolé !" />
          </div>
          {state.status === "error" && (
            <Alert variant="destructive">
              <AlertDescription>{state.message}</AlertDescription>
            </Alert>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel className="h-10 rounded-md">Ne pas envoyer</AlertDialogCancel>
            <Button type="submit" disabled={pending} className="h-10 rounded-md">
              {pending && <Spinner />}
              {pending ? "Envoi…" : "Envoyer l’e-mail"}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** Request a new time or cancel an upcoming booking from the host's dashboard (BKG-010). */
export function HostBookingActions({ bookingId, invitee, canReschedule }: { bookingId: string; invitee: Invitee; canReschedule: boolean }) {
  const [cancelling, setCancelling] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const [state, action, pending] = useActionState<ActionState, FormData>(hostCancelAction, idle);

  if (!cancelling) {
    return (
      <div className="flex flex-col gap-2">
        <div className="grid grid-cols-2 gap-2 md:flex">
          {canReschedule && <RequestReschedule bookingId={bookingId} invitee={invitee} onSent={setSent} />}
          <Button
            type="button"
            variant="destructive"
            className={cn(rowButton, "bg-destructive-soft hover:bg-destructive-soft/80")}
            onClick={() => setCancelling(true)}
          >
            Annuler la réservation
          </Button>
        </div>
        {sent && (
          <Alert variant="success" className="md:max-w-md">
            <AlertDescription>{sent}</AlertDescription>
          </Alert>
        )}
      </div>
    );
  }

  return (
    <form action={action} className="flex w-full flex-col gap-2 md:max-w-sm">
      <input type="hidden" name="bookingId" value={bookingId} />
      <Label htmlFor={`reason-${bookingId}`}>Motif d’annulation (envoyé à {invitee.name})</Label>
      <Input id={`reason-${bookingId}`} name="reason" maxLength={500} />
      {state.status === "error" && (
        <Alert variant="destructive">
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      )}
      <div className="flex gap-2">
        <Button type="submit" variant="destructive" className={rowButton} disabled={pending}>
          {pending && <Spinner />}
          Annuler la réservation
        </Button>
        <Button type="button" variant="ghost" className={rowButton} onClick={() => setCancelling(false)}>
          Retour
        </Button>
      </div>
    </form>
  );
}
