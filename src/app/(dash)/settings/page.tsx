import { PageTitle } from "@/components/ui";
import { SettingsForm } from "@/components/SettingsForm";
import { api } from "@/lib/api";
import type { Settings } from "@/types/api";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  // The API materialises the singleton on first read, so this never 404s —
  // a fresh database returns the seeded defaults.
  const settings = await api.get<Settings>("/settings/all");

  return (
    <>
      <PageTitle
        title="Settings"
        subtitle="Your home page content and the delivery charge. Home page edits appear on the site within a minute; a new charge applies from the next order."
      />
      <SettingsForm settings={settings} />
    </>
  );
}
