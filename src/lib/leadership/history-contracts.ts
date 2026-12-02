export type LeadershipTerm = { id: string; academicYear: string; startsOn: string; endsOn?: string; status: "planned" | "active" | "closed" };
export type LeadershipAssignment = { id: string; termId: string; memberId: string; position: string; startsOn: string; endsOn?: string; handoverFromAssignmentId?: string; handoverNote?: string };
export type LeadershipValidationError = { path: string; message: string };
function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
export function validateLeadershipHistory(terms: readonly LeadershipTerm[], assignments: readonly LeadershipAssignment[]): LeadershipValidationError[] {
  const errors: LeadershipValidationError[] = [];
  const termById = new Map<string, LeadershipTerm>();
  for (const [i, term] of terms.entries()) {
    if (!term.id.trim() || termById.has(term.id)) errors.push({ path: `terms[${i}].id`, message: "term id is empty or duplicated" });
    else termById.set(term.id, term);
    if (!/^\d{4}$/.test(term.academicYear)) errors.push({ path: `terms[${i}].academicYear`, message: "academicYear must be YYYY" });
    if (!validDate(term.startsOn)) errors.push({ path: `terms[${i}].startsOn`, message: "startsOn is not a real calendar date" });
    if (term.endsOn && (!validDate(term.endsOn) || term.endsOn < term.startsOn)) errors.push({ path: `terms[${i}].endsOn`, message: "endsOn is invalid" });
  }
  const seen = new Set<string>();
  const byId = new Map(assignments.map((assignment) => [assignment.id, assignment]));
  for (const [i, assignment] of assignments.entries()) {
    if (!assignment.id.trim() || seen.has(assignment.id)) errors.push({ path: `assignments[${i}].id`, message: "assignment id is empty or duplicated" });
    seen.add(assignment.id);
    const term = termById.get(assignment.termId);
    if (!term) errors.push({ path: `assignments[${i}].termId`, message: "unknown term" });
    if (!assignment.memberId.trim()) errors.push({ path: `assignments[${i}].memberId`, message: "memberId is required" });
    if (!assignment.position.trim()) errors.push({ path: `assignments[${i}].position`, message: "position is required" });
    if (!validDate(assignment.startsOn)) errors.push({ path: `assignments[${i}].startsOn`, message: "startsOn is not a real calendar date" });
    if (assignment.endsOn && (!validDate(assignment.endsOn) || assignment.endsOn < assignment.startsOn)) errors.push({ path: `assignments[${i}].endsOn`, message: "endsOn is invalid" });
    if (term && validDate(assignment.startsOn) && assignment.startsOn < term.startsOn) errors.push({ path: `assignments[${i}].startsOn`, message: "assignment starts before its term" });
    if (term?.endsOn && validDate(assignment.startsOn) && assignment.startsOn > term.endsOn) errors.push({ path: `assignments[${i}].startsOn`, message: "assignment starts after its term" });
    if (term?.endsOn && assignment.endsOn && assignment.endsOn > term.endsOn) errors.push({ path: `assignments[${i}].endsOn`, message: "assignment ends after its term" });
    if (assignment.handoverFromAssignmentId) {
      const source = byId.get(assignment.handoverFromAssignmentId);
      if (!source || source.id === assignment.id || source.position !== assignment.position) errors.push({ path: `assignments[${i}].handoverFromAssignmentId`, message: "handover must reference a different assignment for the same position" });
    }
  }
  return errors;
}
