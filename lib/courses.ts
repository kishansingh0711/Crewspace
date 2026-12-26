// Course catalogue for the Study Library. Branches and semesters depend on the course.
const DATA = ["AI & ML", "Data Science", "Cloud Computing", "Cyber Security"];
export const COURSES: Record<string, { branches: string[]; terms: number; term: string }> = {
  "B.Tech": { branches: ["CSE", "CSE (AI & ML)", "CSE (Data Science)", "IT", "ECE", "Electrical", "EEE", "Mechanical", "Civil", "Biotech"], terms: 8, term: "Semester" },
  Diploma: { branches: ["Computer Science", "IT", "Electronics", "Electrical", "Mechanical", "Civil", "Automobile", "Chemical", "Mechatronics"], terms: 6, term: "Semester" },
  BCA: { branches: ["General", ...DATA], terms: 6, term: "Semester" },
  MCA: { branches: ["General", ...DATA], terms: 4, term: "Semester" },
  BBA: { branches: ["General", "Finance", "Marketing", "HR", "International Business", "Business Analytics"], terms: 6, term: "Semester" },
  MBA: { branches: ["Finance", "Marketing", "HR", "Operations", "IT", "Business Analytics", "International Business"], terms: 4, term: "Semester" },
  "B.Sc": { branches: ["Physics", "Chemistry", "Mathematics", "Computer Science", "IT", "Biotech", "Microbiology", "Botany", "Zoology", "Agriculture"], terms: 6, term: "Semester" },
  "M.Sc": { branches: ["Physics", "Chemistry", "Mathematics", "Computer Science", "IT", "Biotech", "Microbiology", "Botany", "Zoology"], terms: 4, term: "Semester" },
  "B.Pharm": { branches: [], terms: 8, term: "Semester" },
  "D.Pharm": { branches: [], terms: 2, term: "Year" },
};
export const branchesOf = (course: string) => { const c = COURSES[course]; return c && c.branches.length ? [...c.branches, "Other"] : []; };
export const SECTIONS = "ABCDEFGHIJKLMNOP".split("");
export const UNITS = [1, 2, 3, 4, 5, 6];
export const DEFAULT_COLLEGE = "GLA University";
export const termLabel = (course: string, sem: number) => `${COURSES[course]?.term === "Year" ? "Year" : "Sem"} ${sem}`;
export type Scope = { college: string; course: string; branch: string; sem: number; section: string };
export const scopeLabel = (s: Scope) => [s.course, s.branch, termLabel(s.course, s.sem), s.section ? "Sec " + s.section : "All sections"].filter(Boolean).join(" · ");
