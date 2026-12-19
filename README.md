<div align="center">

# OpenCalendar

**Une prise de rendez-vous open source que vous hébergez vous-même.**<br>
Pages de réservation, disponibilités, synchronisation d'agendas, planification d'équipe et intégrations, tout dans le cœur open source.
Sans clé de licence, sans télémétrie.

[![CI](https://github.com/kudretyilmazz/opencalendar/actions/workflows/ci.yml/badge.svg)](https://github.com/kudretyilmazz/opencalendar/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/kudretyilmazz/opencalendar)](https://github.com/kudretyilmazz/opencalendar/releases)
[![License: AGPL v3](https://img.shields.io/badge/license-AGPL--3.0-blue.svg)](./LICENSE)
[![Docker image](https://img.shields.io/badge/docker-ghcr.io-2496ED?logo=docker&logoColor=white)](https://github.com/kudretyilmazz/opencalendar/pkgs/container/opencalendar)

[Démarrage rapide](#démarrage-rapide-auto-hébergement) · [Fonctionnalités](#fonctionnalités) · [Guide utilisateur](./docs/06-user-guide/README.md) · [Auto-hébergement](./docs/03-architecture/self-hosting.md) · [Journal des modifications](./CHANGELOG.md)

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/dashboard-dark.png">
  <img alt="Le tableau de bord d'OpenCalendar : les rendez-vous du jour et du lendemain avec rejoindre, accepter et refuser, les chiffres de la semaine, le lien de réservation, les types d'événements et les horaires de travail" src="docs/images/dashboard.png" width="100%">
</picture>

</div>

> [!NOTE]
> Ce dépôt est un fork de [kudretyilmazz/opencalendar](https://github.com/kudretyilmazz/opencalendar) dont l'interface, les e-mails et les pages publiques sont traduits en français. Les captures d'écran ci-dessous proviennent du projet d'origine et montrent l'interface en anglais.

## Pourquoi OpenCalendar

Une alternative à Cal.com et Calendly que vous faites tourner sur votre propre serveur.

- **Tout est dans le cœur open source.** Round robin, types d'événements collectifs et gérés, formulaires de routage, workflows et webhooks sont inclus. Rien n'est derrière un paywall.
- **Pensé pour l'auto-hébergement.** Une seule image Docker plus PostgreSQL, sans Redis. La configuration se fait au démarrage, les migrations s'exécutent automatiquement, et les endpoints de santé et les métriques Prometheus sont intégrés.
- **Vos données restent les vôtres.** AGPL-3.0, sans clé de licence ni télémétrie. Les identifiants d'agenda sont chiffrés au repos.
- **Accessible.** Conçu selon WCAG 2.2 AA et vérifié avec axe dans la suite end-to-end, avec thèmes clair et sombre et des mises en page qui fonctionnent jusqu'à la largeur d'un téléphone.

## Une page de réservation agréable

Les invités voient les créneaux dans leur propre fuseau horaire, choisissent une durée et réservent en quelques clics. Ils peuvent basculer entre les vues **mois**, **semaine** et **colonnes**.

<table>
  <tr>
    <td width="50%"><img alt="Page de réservation en vue mois avec un jour ouvert et ses créneaux libres" src="docs/images/booking-page.png"></td>
    <td width="50%"><img alt="Page de réservation en vue semaine avec les créneaux libres par jour" src="docs/images/booking-week.png"></td>
  </tr>
  <tr>
    <td align="center"><sub>Vue mois : choisissez un jour, puis une heure</sub></td>
    <td align="center"><sub>Vue semaine : toute la semaine d'un coup d'œil</sub></td>
  </tr>
</table>

## Pilotez votre journée depuis un seul endroit

<table>
  <tr>
    <td width="50%"><img alt="Liste des réservations avec compteurs par onglet, filtre de période, lignes groupées par jour et détails dépliables" src="docs/images/bookings.png"></td>
    <td width="50%"><img alt="Types d'événements avec filtres, nombre de réservations de la semaine, interrupteurs et menu d'actions" src="docs/images/event-types.png"></td>
  </tr>
  <tr>
    <td align="center"><sub><b>Réservations</b> : accepter les demandes, reprogrammer, annuler, signaler les absences</sub></td>
    <td align="center"><sub><b>Types d'événements</b> : durées, lieux, questions, limites, liens privés</sub></td>
  </tr>
</table>

<img alt="Éditeur de disponibilités avec horaires hebdomadaires, vue d'ensemble de la semaine et exceptions par date" src="docs/images/availability.png" width="100%">
<p align="center"><sub><b>Disponibilités</b> : horaires hebdomadaires, exceptions par date, plusieurs plannings, et un outil de diagnostic qui explique pourquoi un créneau est proposé ou non</sub></p>

## Intégrez-le partout, même dans un e-mail

Ouvrez **Intégrer** sur n'importe quel type d'événement, votre profil, une équipe ou un formulaire de routage. Choisissez en ligne, bouton flottant ou popup, ajustez le thème, la couleur de marque et la mise en page, et regardez l'aperçu en direct avant de copier le code.

<table>
  <tr>
    <td width="50%"><img alt="Générateur d'intégration avec réglages, aperçu en direct sur une page d'exemple et code prêt à copier" src="docs/images/embed-builder.png"></td>
    <td width="50%"><img alt="Intégration e-mail : créneaux libres choisis dans la semaine et aperçu de l'e-mail avec un bouton par créneau" src="docs/images/email-embed.png"></td>
  </tr>
  <tr>
    <td align="center"><sub><b>Générateur d'intégration</b> : en ligne, bouton flottant, popup, iframe ou simple lien</sub></td>
    <td align="center"><sub><b>Intégration e-mail</b> : collez des créneaux libres dans Gmail ou Outlook ; chacun ouvre le formulaire de réservation sur ce créneau</sub></td>
  </tr>
</table>

```html
<div data-opencalendar-inline="alex/demo"></div>
<script src="https://cal.example.com/embed.js" async></script>
```

## Sur votre téléphone aussi

<table>
  <tr>
    <td align="center" width="50%"><img alt="Tableau de bord sur un téléphone" src="docs/images/mobile-dashboard.png" width="280"></td>
    <td align="center" width="50%"><img alt="Page de réservation sur un téléphone" src="docs/images/mobile-booking.png" width="280"></td>
  </tr>
</table>

## Fonctionnalités

- **Pages de réservation.**
  - Détection du fuseau horaire, plusieurs durées et vues mois, semaine ou colonnes.
  - Lieux : en personne, téléphone, lien, Jitsi, Google Meet, Microsoft Teams et Zoom.
  - Questions de réservation avec pré-remplissage par URL, places multiples et réservations récurrentes.
  - Confirmation obligatoire, limites, liens à usage unique et politiques d'annulation.
- **Disponibilités.**
  - Horaires hebdomadaires et exceptions par date.
  - Agendas connectés : Google, Microsoft 365, CalDAV (comme iCloud, Fastmail ou Nextcloud) et flux ICS.
  - Un outil de diagnostic qui explique *pourquoi* un créneau est réservable ou non.
- **Équipes.**
  - Types d'événements collectifs et round robin, avec pondération, priorité et hôtes fixes.
  - Types d'événements gérés avec champs verrouillés.
  - Liens de groupe dynamiques, vue des disponibilités de l'équipe et formulaires de routage.
- **Automatisation.** Notifications par e-mail avec invitations d'agenda, workflows de rappel, et webhooks signés avec nouvelles tentatives et journal des envois.
- **Intégrations.**
  - Un générateur d'intégration avec aperçu en direct : en ligne, popup, bouton flottant, iframe et lien.
  - Une intégration e-mail avec liens vers les créneaux.
  - Événements `postMessage` versionnés et redimensionnement automatique.
- **Pensé pour l'auto-hébergement.**
  - Une seule image Docker plus PostgreSQL (sans Redis), configuration au démarrage.
  - Migrations automatiques, endpoints de santé et métriques Prometheus.
  - AGPL-3.0, sans clé de licence, sans télémétrie.

## Démarrage rapide (auto-hébergement)

```bash
git clone https://github.com/mouss/opencalendarfr.git && cd opencalendarfr
cp .env.example .env   # renseignez APP_URL, AUTH_SECRET, ENCRYPTION_KEY, POSTGRES_PASSWORD et le SMTP
docker compose up -d --build
```

L'image publiée sur ghcr.io est celle du projet d'origine, en anglais : pour la version française, construisez l'image depuis ce dépôt comme ci-dessus.

L'application écoute sur `127.0.0.1:3000`. Placez un reverse proxy TLS (par ex. Caddy ou Nginx Proxy Manager) devant et créez votre compte tout de suite : le premier compte devient administrateur. Pour que vous seul puissiez créer des comptes ensuite, mettez `SIGNUP_MODE=invite_only`. Guide complet : [auto-hébergement](./docs/03-architecture/self-hosting.md).

Pour mettre à jour :

```bash
git pull && docker compose build app && docker compose up -d
```

**Coolify :** collez [`deploy/coolify/opencalendar.yaml`](./deploy/coolify/opencalendar.yaml) dans une ressource *Docker Compose Empty*, renseignez vos valeurs SMTP et déployez. Coolify génère les secrets et le domaine ([détails](./docs/03-architecture/self-hosting.md#coolify)).

## Documentation

La documentation détaillée est celle du projet d'origine, en anglais.

- [Guide utilisateur](./docs/06-user-guide/README.md) : utiliser OpenCalendar
- [Auto-hébergement](./docs/03-architecture/self-hosting.md) : installer, configurer, mettre à jour, sauvegarder
- Référence des [webhooks](./docs/03-architecture/api-and-webhooks.md#webhooks) et des [intégrations](./docs/03-architecture/embeds.md)
- [Sécurité](./docs/03-architecture/security.md) · [Journal des modifications](./CHANGELOG.md) · [Feuille de route](./docs/05-roadmap/roadmap.md)
- Tout le reste (recherche, exigences, architecture, ADR) : [`docs/`](./docs/README.md)

## Développement

```bash
npm install
npm run services:up   # PostgreSQL, Mailpit et un serveur CalDAV dans Docker
cp .env.example .env  # puis renseignez AUTH_SECRET et ENCRYPTION_KEY
npm run db:migrate
npm run dev
```

- **Tests :** `npm test` lance les suites unitaires et d'intégration (Docker requis pour Testcontainers). `npm run test:e2e` lance Playwright.
- **Captures du README :** `npm run screenshots` remplit un compte de démo avec des données d'exemple et régénère `docs/images/`.
- **Plus d'infos :** [installation](./docs/04-development/setup.md), [tests](./docs/04-development/testing.md) et [CONTRIBUTING.md](./CONTRIBUTING.md).

Stack technique : Next.js 16 (App Router) · React 19 · TypeScript · PostgreSQL 16 + Drizzle · Better Auth · pg-boss · Tailwind CSS 4 + shadcn/ui · Vitest + Playwright.

## Sécurité

Merci de signaler les vulnérabilités en privé ; voir [SECURITY.md](./SECURITY.md).

## Licence

[GNU Affero General Public License v3.0](./LICENSE). Si vous faites tourner une version modifiée en tant que service, vous devez en proposer le code source à vos utilisateurs. Renseignez `SOURCE_URL` avec l'adresse de votre fork : le pied de page et la page `/about` pointent vers lui (les administrateurs peuvent masquer le lien du pied de page, mais `/about` propose toujours le code source).
