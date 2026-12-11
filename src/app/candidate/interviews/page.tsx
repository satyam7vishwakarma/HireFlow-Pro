import WorkspacePage from "@/components/dashboard/WorkspacePage";

export default function CandidateInterviewsPage() {
  return (
    <WorkspacePage
      mode="interviews"
      allowedRoles={["CANDIDATE"]}
    />
  );
}
