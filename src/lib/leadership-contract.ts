export type LeadershipPosition = {
  key: string;
  label: string;
};

export type LeadershipAssignment = {
  memberId: string;
  positionKey: string;
  startsOn: string;
  endsOn?: string | null;
};

export type LeadershipTerm = {
  academicYear: string;
  startsOn: string;
  endsOn: string;
  assignments: LeadershipAssignment[];
};

export function validateLeadershipTerm(term: LeadershipTerm): string[] {
  const errors: string[] = [];
  if (!/^\d{4}\/\d{4}$/.test(term.academicYear)) errors.push("academicYear must use YYYY/YYYY");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(term.startsOn) || !/^\d{4}-\d{2}-\d{2}$/.test(term.endsOn)) {
    errors.push("term dates must use ISO YYYY-MM-DD");
  } else if (term.startsOn >= term.endsOn) {
    errors.push("term must end after it starts");
  }
  const positions = new Set<string>();
  for (const assignment of term.assignments) {
    if (!assignment.memberId.trim()) errors.push("assignment memberId is required");
    if (!assignment.positionKey.trim()) errors.push("assignment positionKey is required");
    if (positions.has(assignment.positionKey)) errors.push(`duplicate position: ${assignment.positionKey}`);
    positions.add(assignment.positionKey);
    if (assignment.endsOn && assignment.endsOn < assignment.startsOn) {
      errors.push(`assignment ends before it starts: ${assignment.positionKey}`);
    }
  }
  return errors;
}

export function isLeadershipTermValid(term: LeadershipTerm): boolean {
  return validateLeadershipTerm(term).length === 0;
}
