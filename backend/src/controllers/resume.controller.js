const {
  extractResumeInfo,
  calculateATSScore,
  semanticSimilarity,
} = require("../ai/semantic.service");
const Job = require("../models/Job.model");
exports.analyzeResume = async (req, res, next) => {
  try {
    const { resumeText, jobId } = req.body;
    if (!resumeText)
      return res
        .status(400)
        .json({ success: false, message: "Resume text required" });
    const info = await extractResumeInfo(resumeText);
    let ats = null,
      sem = null;
    if (jobId) {
      const job = await Job.findById(jobId);
      if (job) {
        ats = calculateATSScore(resumeText, job);
        sem = Math.round(
          (await semanticSimilarity(
            resumeText,
            job.title +
              " " +
              job.description +
              " " +
              (job.skills || []).join(" "),
          )) * 100,
        );
      }
    }
    res.json({
      success: true,
      analysis: {
        extractedInfo: info,
        atsScore: ats?.total,
        semanticScore: sem,
        matchedSkills: ats?.matchedSkills,
      },
    });
  } catch (err) {
    next(err);
  }
};
