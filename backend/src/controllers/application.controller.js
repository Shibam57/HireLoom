const Application = require("../models/Application.model");
const Job = require("../models/Job.model");
const {
  calculateATSScore,
  extractResumeInfo,
  semanticSimilarity,
  generateRecommendation,
} = require("../ai/semantic.service");
const {
  notifyEmployerNewApplication,
  notifyEmployeeStatusChange,
} = require("../services/notification.service");

exports.applyForJob = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.jobId);
    if (!job)
      return res.status(404).json({ success: false, message: "Job not found" });
    if (job.status === "Closed")
      return res.status(400).json({ success: false, message: "Job is closed" });
    if (
      await Application.findOne({
        job: req.params.jobId,
        employee: req.user._id,
      })
    )
      return res
        .status(409)
        .json({ success: false, message: "Already applied" });
    if (!req.file)
      return res
        .status(400)
        .json({ success: false, message: "Resume required" });
    const { fullName, email, mobile, currentAddress, dateOfBirth } = req.body;
    const app = await Application.create({
      job: req.params.jobId,
      employee: req.user._id,
      employer: job.employer,
      applicantDetails: {
        fullName,
        email,
        mobile,
        currentAddress,
        dateOfBirth,
      },
      resume: { url: req.file.path, publicId: req.file.filename },
    });
    await Job.findByIdAndUpdate(req.params.jobId, {
      $inc: { applicantCount: 1 },
    });
    runAnalysis(app._id, job, req.user).catch(console.error);
    await notifyEmployerNewApplication(job.employer, job, req.user);
    res.status(201).json({
      success: true,
      message: "Applied successfully",
      application: app,
    });
  } catch (err) {
    next(err);
  }
};

const runAnalysis = async (appId, job, employee) => {
  const resumeText =
    [
      employee.skills?.join(" "),
      employee.experience
        ?.map((e) => e.title + " " + e.company + " " + e.description)
        .join(" "),
      employee.education?.map((e) => e.degree + " " + e.institution).join(" "),
      employee.certifications?.join(" "),
    ]
      .filter(Boolean)
      .join(" ") || employee.fullName + " developer";
  const { total: ats, matchedSkills } = calculateATSScore(resumeText, job);
  const sem = await semanticSimilarity(
    resumeText,
    job.title + " " + job.description + " " + (job.skills || []).join(" "),
  );
  const info = await extractResumeInfo(resumeText);
  const missing = (job.skills || []).filter(
    (s) => !resumeText.toLowerCase().includes(s.toLowerCase()),
  );
  const skillScore = job.skills?.length
    ? Math.round((matchedSkills.length / job.skills.length) * 100)
    : 0;
  const rec = await generateRecommendation(resumeText, job, ats, matchedSkills);
  await Application.findByIdAndUpdate(appId, {
    atsScore: ats,
    semanticScore: Math.round(sem * 100),
    skillsMatchScore: skillScore,
    analysisResult: {
      extractedSkills: info.skills || matchedSkills,
      extractedExperience: info.experience || "",
      extractedEducation: info.education || "",
      missingSkills: missing,
      recommendations: rec,
      keywords: info.keywords || [],
    },
  });
};

exports.getJobApplications = async (req, res, next) => {
  try {
    const job = await Job.findOne({
      _id: req.params.jobId,
      employer: req.user._id,
    });
    if (!job)
      return res.status(404).json({ success: false, message: "Not found" });
    const { sort = "-atsScore", status, page = 1, limit = 20 } = req.query;
    const q = { job: req.params.jobId, employer: req.user._id };
    if (status) q.status = status;
    const total = await Application.countDocuments(q);
    const apps = await Application.find(q)
      .populate(
        "employee",
        "fullName email mobile skills experience education profileImage",
      )
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(Number(limit));
    res.json({
      success: true,
      applications: apps,
      pagination: {
        total,
        page: Number(page),
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getEmployerApplications = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const q = { employer: req.user._id };
    if (status) q.status = status;
    const total = await Application.countDocuments(q);
    const apps = await Application.find(q)
      .populate("employee", "fullName email mobile profileImage")
      .populate("job", "title companyName location")
      .sort("-createdAt")
      .skip((page - 1) * limit)
      .limit(Number(limit));
    res.json({
      success: true,
      applications: apps,
      pagination: {
        total,
        page: Number(page),
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.updateApplicationStatus = async (req, res, next) => {
  try {
    const { status, note } = req.body;
    if (!["Pending", "Shortlisted", "Hired", "Rejected"].includes(status))
      return res
        .status(400)
        .json({ success: false, message: "Invalid status" });
    const app = await Application.findOne({
      _id: req.params.applicationId,
      employer: req.user._id,
    })
      .populate("job", "title")
      .populate("employee", "fullName");
    if (!app)
      return res.status(404).json({ success: false, message: "Not found" });
    app.status = status;
    app.statusHistory.push({ status, note });
    await app.save();
    await notifyEmployeeStatusChange(app.employee._id, app.job, status);
    res.json({ success: true, message: "Status updated", application: app });
  } catch (err) {
    next(err);
  }
};

exports.getMyApplications = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const total = await Application.countDocuments({ employee: req.user._id });
    const apps = await Application.find({ employee: req.user._id })
      .populate(
        "job",
        "title companyName location workMode employmentType status",
      )
      .populate("employer", "fullName company")
      .sort("-createdAt")
      .skip((page - 1) * limit)
      .limit(Number(limit));
    res.json({
      success: true,
      applications: apps,
      pagination: {
        total,
        page: Number(page),
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getApplication = async (req, res, next) => {
  try {
    const app = await Application.findById(req.params.id)
      .populate("job")
      .populate("employee", "-password -refreshToken")
      .populate("employer", "fullName company");
    if (!app)
      return res.status(404).json({ success: false, message: "Not found" });
    const uid = req.user._id.toString();
    if (
      app.employee._id.toString() !== uid &&
      app.employer._id.toString() !== uid
    )
      return res.status(403).json({ success: false, message: "Access denied" });
    res.json({ success: true, application: app });
  } catch (err) {
    next(err);
  }
};

exports.checkApplied = async (req, res, next) => {
  try {
    const application = await Application.findOne({
      job: req.params.jobId,
      employee: req.user._id,
    });

    res.json({
      success: true,
      applied: !!application,
    });
  } catch (err) {
    next(err);
  }
};
