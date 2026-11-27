const natural = require("natural");
let openai = null;
try {
  const OpenAI = require("openai");
  if (process.env.OPENAI_API_KEY)
    openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
} catch (e) {}

const tokenizer = new natural.WordTokenizer();

const cosineSimilarity = (a, b) => {
  if (!a || !b || a.length !== b.length) return 0;
  let dot = 0,na = 0,nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] ** 2;
    nb += b[i] ** 2;
  }
  return na && nb ? dot / (Math.sqrt(na) * Math.sqrt(nb)) : 0;
};

const getEmbedding = async (text) => {
  if (!openai) return null;
  try {
    const r = await openai.embeddings.create({
      model: "text-embedding-3-small",
      input: text.substring(0, 8000),
    });
    return r.data[0].embedding;
  } catch {
    return null;
  }
};

const keywordSimilarity = (t1, t2) => {
  const s1 = new Set(
    tokenizer.tokenize(t1.toLowerCase()).filter((t) => t.length > 2),
  );
  const s2 = new Set(
    tokenizer.tokenize(t2.toLowerCase()).filter((t) => t.length > 2),
  );
  const inter = [...s1].filter((t) => s2.has(t));
  const union = new Set([...s1, ...s2]);
  let score = union.size ? inter.length / union.size : 0;
  // domain synonyms bonus
  const pairs = [
    ["frontend", "web developer"],
    ["backend", "server"],
    ["fullstack", "full stack"],
    ["react", "frontend"],
    ["node", "backend"],
    ["python", "data"],
    ["ml", "machine learning"],
    ["devops", "cloud"],
    ["android", "mobile"],
    ["ios", "mobile"],
    ["data analyst", "business intelligence"],
  ];
  const combined = (t1 + " " + t2).toLowerCase();
  for (const [a, b] of pairs) {
    if (combined.includes(a) && combined.includes(b)) score += 0.05;
  }
  return Math.min(1, score);
};

exports.semanticSimilarity = async (t1, t2) => {
  if (openai) {
    const [e1, e2] = await Promise.all([getEmbedding(t1), getEmbedding(t2)]);
    if (e1 && e2) return cosineSimilarity(e1, e2);
  }
  return keywordSimilarity(t1, t2);
};

exports.getEmbedding = getEmbedding;

exports.calculateATSScore = (resumeText, job) => {
  const rl = resumeText.toLowerCase();
  const jobText = [
    job.title,
    job.description,
    ...(job.skills || []),
    ...(job.responsibilities || []),
  ]
    .join(" ")
    .toLowerCase();
  const jobKws = tokenizer.tokenize(jobText).filter((t) => t.length > 3);
  const resumeKws = new Set(tokenizer.tokenize(rl));
  const matched = jobKws.filter((k) => resumeKws.has(k));
  const kwScore = jobKws.length ? (matched.length / jobKws.length) * 40 : 0;
  const jobSkills = (job.skills || []).map((s) => s.toLowerCase());
  const matchedSkills = jobSkills.filter((s) => rl.includes(s));
  const skillScore = jobSkills.length
    ? (matchedSkills.length / jobSkills.length) * 35
    : 0;
  const expKws = [
    "year",
    "years",
    "experience",
    "worked",
    "developed",
    "built",
  ];
  const expScore =
    (expKws.filter((k) => rl.includes(k)).length / expKws.length) * 15;
  const eduKws = [
    "bachelor",
    "master",
    "degree",
    "university",
    "college",
    "phd",
    "b.tech",
  ];
  const eduScore = Math.min(
    10,
    (eduKws.filter((k) => rl.includes(k)).length / 3) * 10,
  );
  return {
    total: Math.min(
      100,
      Math.round(kwScore + skillScore + expScore + eduScore),
    ),
    matchedSkills,
  };
};

exports.extractResumeInfo = async (text) => {
  if (openai) {
    try {
      const r = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        max_tokens: 600,
        messages: [
          {
            role: "user",
            content:
              'Extract from resume, return ONLY JSON {skills:[],experience:"",education:"",certifications:[],keywords[]}: ' +
              text.substring(0, 3000),
          },
        ],
      });
      return JSON.parse(
        r.choices[0].message.content.replace(/```json|```/g, "").trim(),
      );
    } catch {}
  }
  const techSkills = [
    "javascript",
    "python",
    "java",
    "react",
    "nodejs",
    "express",
    "mongodb",
    "sql",
    "html",
    "css",
    "typescript",
    "vue",
    "angular",
    "php",
    "docker",
    "kubernetes",
    "aws",
    "git",
    "machine learning",
    "tensorflow",
    "pytorch",
    "graphql",
    "microservices",
    "agile",
  ];
  const skills = techSkills.filter((s) => text.toLowerCase().includes(s));
  const expMatch = text.match(/(\d+)\+?\s*years?\s*(of\s*)?(experience|exp)/i);
  return {
    skills,
    experience: expMatch ? expMatch[1] + " years experience" : "Not detected",
    education: "Not detected",
    certifications: [],
    keywords: skills,
  };
};

exports.matchEmployeeToJobs = async (employee, jobs) => {
  const { semanticSimilarity } = exports;
  const profileText = [
    employee.skills?.join(" "),
    employee.interestDomains?.join(" "),
    employee.experience?.map((e) => e.title + " " + e.description).join(" "),
  ]
    .filter(Boolean)
    .join(" ");
  const scored = await Promise.all(
    jobs.map(async (job) => {
      const jobText =
        job.title + " " + job.description + " " + (job.skills || []).join(" ");
      const score = await semanticSimilarity(profileText, jobText);
      return { job, score };
    }),
  );
  return scored.sort((a, b) => b.score - a.score);
};

exports.generateRecommendation = async (
  resumeText,
  job,
  atsScore,
  matchedSkills,
) => {
  const missing = (job.skills || []).filter(
    (s) => !resumeText.toLowerCase().includes(s.toLowerCase()),
  );
  if (openai) {
    try {
      const r = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        max_tokens: 300,
        messages: [
          {
            role: "user",
            content:
              "Job: " +
              job.title +
              ". ATS: " +
              atsScore +
              "%. Matched: " +
              matchedSkills.join(",") +
              ". Missing: " +
              missing.join(",") +
              ". Give 2-sentence hiring recommendation.",
          },
        ],
      });
      return r.choices[0].message.content;
    } catch {}
  }
  if (atsScore >= 75)
    return (
      "Strong candidate (" +
      atsScore +
      "% ATS). Skills align well with requirements."
    );
  if (atsScore >= 50)
    return (
      "Moderate match (" +
      atsScore +
      "%). Missing: " +
      missing.slice(0, 3).join(", ") +
      ". Consider for interview."
    );
  return (
    "Low match (" +
    atsScore +
    "%). Significant gaps in: " +
    missing.slice(0, 3).join(", ") +
    "."
  );
};
