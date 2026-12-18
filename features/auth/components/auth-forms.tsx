"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { FormField } from "@/components/form-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { authClient } from "@/lib/auth/client";

type Status = { tone: "error" | "success"; message: string } | null;

function StatusAlert({ status }: { status: NonNullable<Status> }) {
  return (
    <Alert variant={status.tone === "error" ? "destructive" : "success"}>
      <AlertDescription>{status.message}</AlertDescription>
    </Alert>
  );
}

function AuthCardHeader({ title, description }: { title: string; description?: string }) {
  return (
    <CardHeader>
      <CardTitle>
        <h1 className="text-xl font-semibold">{title}</h1>
      </CardTitle>
      {description && <CardDescription>{description}</CardDescription>}
    </CardHeader>
  );
}

const formValue = (event: FormEvent<HTMLFormElement>, name: string) =>
  String(new FormData(event.currentTarget).get(name) ?? "");

function errorMessage(error: { status?: number; message?: string; code?: string } | null): string {
  if (!error) return "Une erreur est survenue. Veuillez réessayer.";
  if (error.status === 403 && error.code === "EMAIL_NOT_VERIFIED") return "Veuillez d’abord vérifier votre adresse e-mail. Nous vous avons envoyé un nouveau lien.";
  if (error.status === 429) return error.message || "Trop de tentatives. Veuillez patienter un instant avant de réessayer.";
  return error.message || "Une erreur est survenue. Veuillez réessayer.";
}

function useSubmit() {
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<Status>(null);
  const run = async (action: () => Promise<Status>) => {
    setPending(true);
    setStatus(null);
    try {
      setStatus(await action());
    } catch {
      setStatus({ tone: "error", message: "Erreur réseau. Veuillez réessayer." });
    } finally {
      setPending(false);
    }
  };
  return { pending, status, run };
}

export type SocialProvider = "google" | "microsoft";
const PROVIDER_LABELS: Record<SocialProvider, string> = { google: "Google", microsoft: "Microsoft" };

function SocialButtons({ providers, next = "/dashboard" }: { providers: SocialProvider[]; next?: string }) {
  if (providers.length === 0) return null;
  return (
    <div className="flex flex-col gap-2">
      {providers.map((provider) => (
        <Button
          key={provider}
          type="button"
          variant="outline"
          onClick={() => authClient.signIn.social({ provider, callbackURL: next })}
        >
          Continuer avec {PROVIDER_LABELS[provider]}
        </Button>
      ))}
      <div className="my-2 flex items-center gap-3 text-xs text-muted-foreground">
        <Separator className="flex-1" /> ou <Separator className="flex-1" />
      </div>
    </div>
  );
}

export function LoginForm({ providers, next = "/dashboard" }: { providers: SocialProvider[]; next?: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<"password" | "magic">("password");
  const { pending, status, run } = useSubmit();

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const email = formValue(event, "email");
    if (mode === "magic") {
      return run(async () => {
        const { error } = await authClient.signIn.magicLink({ email, callbackURL: next });
        return error
          ? { tone: "error", message: errorMessage(error) }
          : { tone: "success", message: "Consultez votre boîte de réception : un lien de connexion vous a été envoyé. Il expire dans 15 minutes." };
      });
    }
    return run(async () => {
      const { error } = await authClient.signIn.email({ email, password: formValue(event, "password"), callbackURL: next });
      if (error) return { tone: "error", message: errorMessage(error) };
      router.push(next);
      router.refresh();
      return null;
    });
  };

  return (
    <Card>
      <AuthCardHeader title="Se connecter" description="Bon retour parmi nous." />
      <CardContent className="flex flex-col gap-5">
        <SocialButtons providers={providers} next={next} />
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <FormField label="E-mail" htmlFor="email">
            <Input id="email" name="email" type="email" autoComplete="email" required />
          </FormField>
          {mode === "password" && (
            <FormField label="Mot de passe" htmlFor="password">
              <Input id="password" name="password" type="password" autoComplete="current-password" required />
            </FormField>
          )}
          {status && <StatusAlert status={status} />}
          <Button type="submit" disabled={pending}>
            {pending && <Spinner />}
            {pending ? "Veuillez patienter…" : mode === "password" ? "Se connecter" : "Recevoir un lien de connexion par e-mail"}
          </Button>
        </form>
        <div className="flex flex-col items-center gap-1 text-center text-sm">
          <Button type="button" variant="link" className="text-muted-foreground" onClick={() => setMode(mode === "password" ? "magic" : "password")}>
            {mode === "password" ? "Se connecter avec un lien e-mail à la place" : "Se connecter avec un mot de passe à la place"}
          </Button>
          <Button asChild variant="link" className="text-muted-foreground">
            <Link href="/forgot-password">Mot de passe oublié ?</Link>
          </Button>
          <p className="text-muted-foreground">
            Pas encore de compte ?{" "}
            <Link href="/signup" className="font-medium text-foreground underline-offset-4 hover:underline">
              Créer un compte
            </Link>
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export function SignupForm({ providers }: { providers: SocialProvider[] }) {
  const router = useRouter();
  const { pending, status, run } = useSubmit();

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const email = formValue(event, "email");
    return run(async () => {
      const { error } = await authClient.signUp.email({
        name: formValue(event, "name"),
        email,
        password: formValue(event, "password"),
        callbackURL: "/dashboard",
      });
      if (error) return { tone: "error", message: errorMessage(error) };
      router.push(`/check-email?email=${encodeURIComponent(email)}`);
      return null;
    });
  };

  return (
    <Card>
      <AuthCardHeader title="Créez votre compte" description="Partagez votre lien de réservation en quelques minutes." />
      <CardContent className="flex flex-col gap-5">
        <SocialButtons providers={providers} />
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <FormField label="Nom" htmlFor="name">
            <Input id="name" name="name" autoComplete="name" required maxLength={100} />
          </FormField>
          <FormField label="E-mail" htmlFor="email">
            <Input id="email" name="email" type="email" autoComplete="email" required />
          </FormField>
          <FormField label="Mot de passe" htmlFor="password" hint="Au moins 10 caractères.">
            <Input id="password" name="password" type="password" autoComplete="new-password" minLength={10} required />
          </FormField>
          {status && <StatusAlert status={status} />}
          <Button type="submit" disabled={pending}>
            {pending && <Spinner />}
            {pending ? "Création du compte…" : "Créer un compte"}
          </Button>
        </form>
        <p className="text-center text-sm text-muted-foreground">
          Vous avez déjà un compte ?{" "}
          <Link href="/login" className="font-medium text-foreground underline-offset-4 hover:underline">
            Se connecter
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

export function ForgotPasswordForm() {
  const { pending, status, run } = useSubmit();
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const email = formValue(event, "email");
    return run(async () => {
      const { error } = await authClient.requestPasswordReset({ email, redirectTo: "/reset-password" });
      return error
        ? { tone: "error", message: errorMessage(error) }
        : { tone: "success", message: "Si un compte existe pour cette adresse e-mail, un lien de réinitialisation vous a été envoyé. Il expire dans 60 minutes." };
    });
  };
  return (
    <Card>
      <AuthCardHeader title="Réinitialisez votre mot de passe" description="Nous vous enverrons un lien par e-mail pour en choisir un nouveau." />
      <CardContent className="flex flex-col gap-5">
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <FormField label="E-mail" htmlFor="email">
            <Input id="email" name="email" type="email" autoComplete="email" required />
          </FormField>
          {status && <StatusAlert status={status} />}
          <Button type="submit" disabled={pending}>
            {pending && <Spinner />}
            Envoyer le lien de réinitialisation
          </Button>
        </form>
        <Button asChild variant="link" className="self-center text-muted-foreground">
          <Link href="/login">Retour à la connexion</Link>
        </Button>
      </CardContent>
    </Card>
  );
}

export function ResetPasswordForm({ token }: { token: string | null }) {
  const router = useRouter();
  const { pending, status, run } = useSubmit();
  if (!token) return <StatusAlert status={{ tone: "error", message: "Ce lien de réinitialisation est invalide ou expiré. Demandez-en un nouveau." }} />;

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    return run(async () => {
      const { error } = await authClient.resetPassword({ token, newPassword: formValue(event, "password") });
      if (error) return { tone: "error", message: errorMessage(error) };
      router.push("/login?reset=1");
      return null;
    });
  };
  return (
    <Card>
      <AuthCardHeader title="Choisissez un nouveau mot de passe" />
      <CardContent>
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <FormField label="Nouveau mot de passe" htmlFor="password" hint="Au moins 10 caractères.">
            <Input id="password" name="password" type="password" autoComplete="new-password" minLength={10} required />
          </FormField>
          {status && <StatusAlert status={status} />}
          <Button type="submit" disabled={pending}>
            {pending && <Spinner />}
            Mettre à jour le mot de passe
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
