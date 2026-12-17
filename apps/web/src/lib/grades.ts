export interface GradeInfo {
  grade: string;
  points: number;
  remark: string;
}

/** Kenyan secondary school grading bands (percentage-based). */
export function gradeFor(marks: number, maxMarks: number): GradeInfo | null {
  const max = Number(maxMarks);
  if (!Number.isFinite(max) || max <= 0 || !Number.isFinite(marks)) return null;

  const percent = (marks / max) * 100;

  if (percent >= 80) return { grade: "A", points: 12, remark: "Excellent" };
  if (percent >= 75) return { grade: "A-", points: 11, remark: "Very good" };
  if (percent >= 70) return { grade: "B+", points: 10, remark: "Good" };
  if (percent >= 65) return { grade: "B", points: 9, remark: "Good" };
  if (percent >= 60) return { grade: "B-", points: 8, remark: "Fairly good" };
  if (percent >= 55) return { grade: "C+", points: 7, remark: "Fair" };
  if (percent >= 50) return { grade: "C", points: 6, remark: "Fair" };
  if (percent >= 45) return { grade: "C-", points: 5, remark: "Pass" };
  if (percent >= 40) return { grade: "D+", points: 4, remark: "Pass" };
  if (percent >= 35) return { grade: "D", points: 3, remark: "Pass" };
  if (percent >= 30) return { grade: "D-", points: 2, remark: "Pass" };
  return { grade: "E", points: 1, remark: "Fail" };
}

export function percentage(marks: number, maxMarks: number): number {
  const max = Number(maxMarks);
  if (!Number.isFinite(max) || max <= 0) return 0;
  return Math.round((marks / max) * 1000) / 10;
}
