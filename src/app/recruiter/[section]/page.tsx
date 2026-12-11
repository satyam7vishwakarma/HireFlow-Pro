import { Suspense } from "react";
import { notFound } from "next/navigation";
import WorkspacePage from "@/components/dashboard/WorkspacePage";
import type {
  WorkspaceMode,
} from "@/components/dashboard/HiringWorkspace";

const sections: Record<string, WorkspaceMode> = {
  applicants: "applicants",
  pipeline: "pipeline",
  interviews: "interviews",
  analytics: "analytics",
};

interface Props {
  params: Promise<{ section: string }>;
}

async function Content({ params }: Props) {
  const { section } = await params;

  if (!Object.prototype.hasOwnProperty.call(sections, section)) {
    notFound();
  }

  return (
    <WorkspacePage
      mode={sections[section]}
      allowedRoles={["RECRUITER"]}
    />
  );
}

export default function RecruiterSectionPage(props: Props) {
  return (
    <Suspense fallback={<div className="p-8">Loading workspace...</div>}>
      <Content {...props} />
    </Suspense>
  );
}
