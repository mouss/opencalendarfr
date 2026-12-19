import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Vérifiez votre e-mail" };

export default async function CheckEmailPage({ searchParams }: PageProps<"/check-email">) {
  const { email } = await searchParams;
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1 className="text-xl font-semibold">Vérifiez votre e-mail</h1>
        </CardTitle>
        <CardDescription>
          Nous avons envoyé un lien de vérification{typeof email === "string" ? <> à <strong className="text-foreground">{email}</strong></> : null}.
          Cliquez dessus pour activer votre compte. Le lien expire dans 24 heures.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button asChild variant="link" className="px-0">
          <Link href="/login">Retour à la connexion</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
