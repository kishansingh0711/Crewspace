import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { knownColleges, myCr } from "@/lib/library";
import { COURSES, DEFAULT_COLLEGE, scopeLabel } from "@/lib/courses";
import { nextSemester } from "@/app/library-actions";
import SubmitButton from "@/components/SubmitButton";
import { ApplyCr, StudentForm } from "@/components/ProfileForms";
import { LibraryTabs } from "@/components/DocCard";
export default async function Page() {
  const u = await requireUser(), cr = await myCr(u.id);
  return (
    <>
      <h1>Student profile</h1>
      <LibraryTabs at="profile" />
      <section className="card" style={{ marginBottom: 16 }}>
        <StudentForm key={"profile" + u.sem} colleges={await knownColleges()} rollNo={u.rollNo} init={{ college: u.college || DEFAULT_COLLEGE, course: u.course, branch: u.branch, sem: u.sem, section: u.section }} />
        {u.course && u.sem < (COURSES[u.course]?.terms ?? 0) && <form action={nextSemester} key={"next" + u.sem}><SubmitButton>Move to the next {COURSES[u.course].term.toLowerCase()}</SubmitButton></form>}
      </section>
      <section className="card">
        <h2>Class representative</h2>
        {!cr && <><p className="muted">A CR checks the uploads of their own section. The Admin approves each request.</p><ApplyCr /></>}
        {cr?.status === "PENDING" && <p>Your request for {scopeLabel(cr)} is waiting for the Admin.</p>}
        {cr?.status === "ACTIVE" && <p>You are the CR for <b>{scopeLabel(cr)}</b>. <Link href="/cr"><u>Open CR Panel</u></Link></p>}
      </section>
    </>
  );
}
