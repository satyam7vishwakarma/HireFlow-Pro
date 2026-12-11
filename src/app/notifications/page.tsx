import WorkspacePage from "@/components/dashboard/WorkspacePage";

export default function NotificationsPage() {
  return (
    <WorkspacePage
      mode="notifications"
      allowedRoles={["ADMIN", "RECRUITER", "CANDIDATE"]}
    />
  );
}
