export type LeadershipTerm = {
  id: string;
  academicYear: string;
  startsOn: string;
  endsOn?: string;
  status: "planned" | "active" | "closed";
};

export type LeadershipAssignment = {
  id: string;
  termId: string;
  memberId: string;
  position: string;
  startsOn: string;
  endsOn?: string;
  handoverFromAssignmentId?: string;
  handoverNote?: string;
};

export type LeadershipValidationError = { path: string; message: string };

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function validateLeadershipHistory(
  terms: readonly LeadershipTerm[],
  assignments: readonly LeadershipAssignment[],
): LeadershipValidationError[] {
  const errors: LeadershipValidationError[] = [];
  const termIds = new Set(terms.map((term) => term.id));
  const assignmentIds = new Set<string>();

  for (const [i, term] of terms.entries()) {
    if (!/^\d{4}$/.test(term.academicYear)) errors.push({ path: `terms[${i}].academicYear`, message: "academicYear must be YYYY" });
    if (!DATE.test(term.startsOn)) errors.push({ path: `terms[${i}].startsOn`, message: "startsOn must be YYYY-MM-DD" });
    if (term.endsOn && (!DATE.test(term.endsOn) || term.endsOn < term.startsOn)) errors.push({ path: `terms[${i}].endsOn`, message: "endsOn is invalid" });
  }

  for (const [i, assignment] of assignments.entries()) {
    if (assignmentIds.has(assignment.id)) errors.push({ path: `assignments[${i}].id`, message: "duplicate assignment id" });
    assignmentIds.add(assignment.id);
    if (!termIds.has(assignment.termId)) errors.push({ path: `assignments[${i}].termId`, message: "unknown term" });
    if (!assignment.memberId.trim()) errors.push({ path: `assignments[${i}].memberId`, message: "memberId is required" });
    if (!assignment.position.trim()) errors.push({ path: `assignments[${i}].position`, message: "position is required" });
    if (!DATE.test(assignment.startsOn)) errors.push({ path: `assignments[${i}].startsOn`, message: "startsOn must be YYYY-MM-DD" });
    if (assignment.endsOn && (!DATE.test(assignment.endsOn) || assignment.endsOn < assignment.startsOn)) errors.push({ path: `assignments[${i}].endsOn`, message: "endsOn is invalid" });
    if (assignment.handoverFromAssignmentId && !assignmentIds.has(assignment.handoverFromAssignmentId)) errors.push({ path: `assignments[${i}].handoverFromAssignmentId`, message: "handover source must reference an earlier assignment" });
  }
  return errors;
}
