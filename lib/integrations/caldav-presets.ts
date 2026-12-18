/** Guided CalDAV setups (INT-004). Kept dependency-free so client components can import it. */
export const CALDAV_PRESETS = {
  icloud: { name: "iCloud", serverUrl: "https://caldav.icloud.com", help: "Utilisez un mot de passe spécifique à l’application généré sur appleid.apple.com." },
  fastmail: { name: "Fastmail", serverUrl: "https://caldav.fastmail.com/dav/calendars", help: "Créez un mot de passe d’application avec accès CalDAV." },
  nextcloud: { name: "Nextcloud", serverUrl: "https://your-nextcloud.example.com/remote.php/dav", help: "Utilisez un mot de passe d’application (Paramètres → Sécurité)." },
  other: { name: "Autre serveur CalDAV", serverUrl: "", help: "Saisissez l’URL CalDAV de votre serveur." },
} as const;
