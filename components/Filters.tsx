"use client";
import Link from "next/link";
import ScopeFields, { UnitSelect, type ScopeInit } from "./ScopeFields";
export default function Filters({ init, colleges, q, kind, sort, unit, subject, subjects }: { subject: string; subjects: string[]; init: ScopeInit; colleges: string[]; q: string; kind: string; sort: string; unit: number }) {
  return (
    <form className="card lib-form" action="/library" method="get">
      <input type="search" name="q" defaultValue={q} placeholder="Search by title, subject, course code or topic" aria-label="Search the library" />
      <ScopeFields init={init} colleges={colleges} any />
      <div className="row" style={{ marginBottom: 0 }}>
        <select name="kind" defaultValue={kind} aria-label="Type"><option value="">Notes and PYQ</option><option value="NOTES">Notes only</option><option value="PYQ">PYQ only</option></select>
        <select name="subject" defaultValue={subject} aria-label="Subject"><option value="">All subjects</option>{subjects.map((x) => <option key={x}>{x}</option>)}</select>
        <UnitSelect value={unit} any />
        <select name="sort" defaultValue={sort} aria-label="Sort by"><option value="">Most downloaded</option><option value="new">Newest first</option></select>
        <button className="primary">Search</button>
        <Link href="/library?all=1">Show everything</Link>
      </div>
    </form>
  );
}
