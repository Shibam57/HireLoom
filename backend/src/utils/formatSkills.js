const formatSkills = (skills) => {

  if (!skills) {
    return [];
  }

  const skillsArray =
    Array.isArray(skills)
      ? skills
      : skills.split(",");

  return [
    ...new Set(
      skillsArray
        .map((skill) =>
          skill.trim().toLowerCase()
        )
        .filter(Boolean)
    ),
  ];
};

module.exports = formatSkills;