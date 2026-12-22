import { requirePageUser } from "@/backend/lib/auth";
import { PageHeader } from "@/frontend/components/ui/PageHeader";
import { UsersManager } from "@/frontend/components/admin/UsersManager";

export default async function AdminUsersPage() {
  const user = await requirePageUser("admin");

  return (
    <div>
      <PageHeader title="Users" />
      <UsersManager currentUserId={user.id} />
    </div>
  );
}
