export function calculateSkillMatch(
  requiredSkills: string[],
  candidateSkills: string[]
) {
  const normalize = (value: string) =>
    value.trim().toLowerCase().replace(/\s+/g, " ");

  const candidateSet = new Set(
    candidateSkills.map(normalize).filter(Boolean)
  );

  const required = Array.from(
    new Map(
      requiredSkills
        .filter((skill) => skill.trim())
        .map((skill) => [normalize(skill), skill])
    ).values()
  );

  const matchedSkills = required.filter(
    (skill) => candidateSet.has(normalize(skill))
  );

  const missingSkills = required.filter(
    (skill) => !candidateSet.has(normalize(skill))
  );

  return {
    matchScore: required.length
      ? Math.round(matchedSkills.length / required.length * 100)
      : null,
    matchedSkills,
    missingSkills,
  };
}
