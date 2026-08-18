import { PageTitle } from "@/components/ui";
import { ProfileForms } from "@/components/ProfileForms";
import { requireAdmin } from "@/lib/guard";

export const metadata = { title: "Your profile" };

export default async function ProfilePage() {
  // The layout guard already ran; this is for the current values on the form.
  const user = await requireAdmin();

  return (
    <>
      <PageTitle
        title="Your profile"
        subtitle="Your account details, and where to change your password."
      />
      <ProfileForms user={user} />
    </>
  );
}
