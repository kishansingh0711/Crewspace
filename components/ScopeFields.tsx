"use client";
import { useState } from "react";
import { COURSES, SECTIONS, UNITS, branchesOf } from "@/lib/courses";
export type ScopeInit = { college?: string; course?: string; branch?: string; sem?: number; section?: string };
export type ScopeValue = Required<ScopeInit>;
/** College, course, branch, semester and section. Branch and semester change with the course. */
const OTHER = "__other";
export default function ScopeFields({ init = {}, colleges, any = false, sectionOptional = false, onChange }: { init?: ScopeInit; colleges: string[]; any?: boolean; sectionOptional?: boolean; onChange?: (v: ScopeValue) => void }) {
  const [v, setV] = useState<ScopeValue>({ college: init.college ?? "", course: init.course ?? "", branch: init.branch ?? "", sem: init.sem ?? 0, section: init.section ?? "" });
  const set = (p: Partial<ScopeValue>) => { const next = { ...v, ...p }; setV(next); onChange?.(next); };
  const [typing, setTyping] = useState(!any && !!init.college && !colleges.includes(init.college));
  const c = COURSES[v.course], branches = branchesOf(v.course), term = c?.term ?? "Semester";
  const first = (label: string, one: string) => <option value="">{any ? `All ${label}` : `Choose ${one}`}</option>;
  return (
    <div className="scope">
      <label>College<select name={typing ? undefined : "college"} value={typing ? OTHER : v.college} onChange={(e) => { const x = e.target.value; setTyping(x === OTHER); set({ college: x === OTHER ? "" : x }); }} required={!any}>
        <option value="">{any ? "All colleges" : "Choose college"}</option>{colleges.map((x) => <option key={x}>{x}</option>)}{!any && <option value={OTHER}>Other (not in the list)</option>}</select>
        {typing && <input name="college" value={v.college} onChange={(e) => set({ college: e.target.value })} placeholder="Full college name" aria-label="Full college name" maxLength={80} required />}</label>
      <label>Course<select name="course" value={v.course} onChange={(e) => set({ course: e.target.value, branch: "", sem: 0 })} required={!any}>{first("courses", "course")}{Object.keys(COURSES).map((x) => <option key={x}>{x}</option>)}</select></label>
      {branches.length > 0 && <label>Branch<select name="branch" value={v.branch} onChange={(e) => set({ branch: e.target.value })} required={!any}>{first("branches", "branch")}{branches.map((x) => <option key={x}>{x}</option>)}</select></label>}
      <label>{term}<select name="sem" value={v.sem || ""} onChange={(e) => set({ sem: Number(e.target.value) })} required={!any}>{first(term.toLowerCase() + "s", term.toLowerCase())}{Array.from({ length: c?.terms ?? 8 }, (_, i) => <option key={i} value={i + 1}>{term} {i + 1}</option>)}</select></label>
      <label>Section<select name="section" value={v.section} onChange={(e) => set({ section: e.target.value })} required={!any && !sectionOptional}>{sectionOptional && !any ? <option value="">All sections</option> : first("sections", "section")}{SECTIONS.map((x) => <option key={x} value={x}>Section {x}</option>)}</select></label>
    </div>
  );
}
export function UnitSelect({ value, any = false }: { value?: number; any?: boolean }) {
  return <select name="unit" defaultValue={value || ""} aria-label="Syllabus unit"><option value="">{any ? "All units" : "Whole syllabus"}</option>{UNITS.map((x) => <option key={x} value={x}>Unit {x}</option>)}</select>;
}
