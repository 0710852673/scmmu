export type LeadershipAssignment = {
  memberId: string;
  position: string;
  termStart: string;
  termEnd?: string;
};

export function validateLeadershipAssignment(input: LeadershipAssignment): string[] {
  const errors: string[] = [];
  if (!input.memberId.trim()) errors.push("memberId is required");
  if (!input.position.trim()) errors.push("position is required");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.termStart)) errors.push("termStart must be YYYY-MM-DD");
  if (input.termEnd && !/^\d{4}-\d{2}-\d{2}$/.test(input.termEnd)) errors.push("termEnd must be YYYY-MM-DD");
  if (input.termEnd && input.termEnd < input.termStart) errors.push("termEnd cannot precede termStart");
  return errors;
}
