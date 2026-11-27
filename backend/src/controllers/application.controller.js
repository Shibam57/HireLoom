const V = require("../utils/validation");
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
    const job = await Job.findById(V.id(req.params.jobId));
    if (!job)
      return res.status(404).json({ success: false, message: "Job not found" });
    if (job.status === "Closed" || (job.deadline && job.deadline < new Date()))
      return res.status(400).json({ success: false, message: "Job is closed" });
    if (
      await Application.findOne({
        job: V.id(req.params.jobId),
        employee: req.user._id,
      })
    )
      return res
        .status(409)
        .json({ success: false, message: "Already applied" });
    if (!req.file && !req.user.resume?.url)
      return res
        .status(400)
        .json({ success: false, message: "Resume required" });
    const fullName=V.text(req.body.fullName ?? req.user.fullName,'full name',{required:true,max:100});
    const email=V.email(req.body.email ?? req.user.email);
    const mobile=V.text(req.body.mobile ?? req.user.mobile,'mobile',{max:20});
    const currentAddress=V.text(req.body.currentAddress ?? req.user.currentAddress,'address');
    const dateOfBirth=req.body.dateOfBirth || req.user.dateOfBirth;
    const suppliedText=V.text(req.body.resumeText,'resume text',{max:50000});
    const reserved=await Job.findOneAndUpdate({_id:job._id,status:'Active',$or:[{deadline:null},{deadline:{$gte:new Date()}}]},{$inc:{applicantCount:1}});
    if(!reserved)throw V.bad('Job is no longer accepting applications',409);
    let app;
    try {app = await Application.create({
      job: V.id(req.params.jobId),
      employee: req.user._id,
      employer: job.employer,
      applicantDetails: {
        fullName,
        email,
        mobile,
        currentAddress,
        dateOfBirth,
      },
      resume: req.file ? { url: req.file.path, publicId: req.file.filename } : {url:req.user.resume.url,publicId:req.user.resume.publicId},
      analysisSource:suppliedText?'resumeText':'profile',
      statusHistory:[{status:'Pending'}],
    });}catch(e){await Job.updateOne({_id:job._id},{$inc:{applicantCount:-1}}).catch(()=>{});throw e;}
    if(req.file)req.file.committed=true;
    runAnalysis(app._id, job, req.user, suppliedText).catch(async e=>{console.error('Analysis failed:',e.name);try{await Application.updateOne({_id:app._id},{$set:{analysisStatus:'failed'}});}catch{}});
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

const runAnalysis = async (appId, job, employee, suppliedText) => {
  const resumeText = suppliedText ||
    [
      employee.skills?.join(" "),
      employee.experience
        ?.map((e) => e.title + " " + e.company + " " + e.description)
        .join(" "),
      employee.education?.map((e) => e.degree + " " + e.institution).join(" "),
      employee.certifications?.join(" "),
    ]
      .filter(Boolean)
      .join(" ") || "";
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
    analysisStatus: "completed",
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
    const {page,limit}=V.pagination(req.query,20); const {status}=req.query; const sort=V.sortBy(req.query.sort,["atsScore","semanticScore","skillsMatchScore","createdAt","updatedAt"],"-atsScore");
    const q = { job: V.id(req.params.jobId), employer: req.user._id };
    if (status) q.status = V.enumValue(status,["Pending","Shortlisted","Hired","Rejected"],"status");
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
    const {page,limit}=V.pagination(req.query,20); const {status}=req.query;
    const q = { employer: req.user._id };
    if (status) q.status = V.enumValue(status,["Pending","Shortlisted","Hired","Rejected"],"status");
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
    const { status } = req.body; const note=V.text(req.body.note,"note",{max:2000});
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
    if (app.employee && app.job) await notifyEmployeeStatusChange(app.employee._id, app.job, status);
    res.json({ success: true, message: "Status updated", application: app });
  } catch (err) {
    next(err);
  }
};

exports.getMyApplications = async (req, res, next) => {
  try {
    const {page,limit}=V.pagination(req.query);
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
    const ownerField=req.userRole=== "employer"?"employer":"employee";
    const app = await Application.findOne({_id:V.id(req.params.id),[ownerField]:req.user._id})
      .populate("job")
      .populate("employee", "-password -refreshToken")
      .populate("employer", "fullName company");
    if (!app)
      return res.status(404).json({ success: false, message: "Not found" });
    res.json({ success: true, application: app });
  } catch (err) {
    next(err);
  }
};

exports.checkApplied = async (req, res, next) => {
  try {
    const application = await Application.findOne({
      job: V.id(req.params.jobId),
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
