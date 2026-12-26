import { requireUser } from "@/lib/auth";
import { knownColleges } from "@/lib/library";
import { DEFAULT_COLLEGE } from "@/lib/courses";
import UploadForm from "@/components/UploadForm";
import { LibraryTabs } from "@/components/DocCard";
export default async function Page() {
  const u = await requireUser();
  return (
    <>
      <h1>Upload to the library</h1>
      <LibraryTabs at="upload" />
      <UploadForm colleges={await knownColleges()} init={{ college: u.college || DEFAULT_COLLEGE, course: u.course, branch: u.branch, sem: u.sem, section: u.section }} />
    </>
  );
}
