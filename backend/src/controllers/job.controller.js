const Job = require("../models/Job.model");
const Application = require("../models/Application.model");
const Employee = require("../models/Employee.model");
const {
  getEmbedding,
  matchEmployeeToJobs,
  semanticSimilarity,
} = require("../ai/semantic.service");
const { notifyEmployeeJobMatch } = require("../services/notification.service");

exports.createJob = async (req, res, next) => {
  try {
    const {
      title,
      employmentType,
      experienceRequired,
      salaryMin,
      salaryMax,
      skills,
      description,
      responsibilities,
      qualifications,
      location,
      workMode,
      deadline,
    } = req.body;

    const normalizeArray = (value, separator = ",") => {
      if (!value) {
        return [];
      }

      // CONVERT TO ARRAY
      const arr = Array.isArray(value)
        ? value.flatMap((item) => String(item).split(separator))
        : String(value).split(separator);

      // NORMALIZE + REMOVE EMPTY
      const normalized = arr

        .map((item) => item.trim().toLowerCase())

        .filter(Boolean);

      // REMOVE DUPLICATES
      return [...new Set(normalized)];
    };

    const job = await Job.create({
      employer: req.user._id,
      companyName: req.user.company.name,
      title,
      employmentType,
      experienceRequired,
      salaryRange: { min: salaryMin, max: salaryMax },
      skills: normalizeArray(skills),
      description,
      responsibilities: normalizeArray(responsibilities, "\n"),
      qualifications: normalizeArray(qualifications, "\n"),
      location,
      workMode,
      deadline: deadline ? new Date(deadline) : null,
    });
    const emb = await getEmbedding(
      title + " " + description + " " + (job.skills || []).join(" "),
    );
    if (emb) await Job.findByIdAndUpdate(job._id, { embedding: emb });
    notifyMatchingEmployees(job).catch(console.error);
    res.status(201).json({ success: true, message: "Job posted", job });
  } catch (err) {
    next(err);
  }
};

const notifyMatchingEmployees = async (job) => {
  const employees = await Employee.find({ isActive: true });
  const jobText =
    job.title + " " + job.description + " " + (job.skills || []).join(" ");
  for (const emp of employees) {
    const profile = [emp.skills?.join(" "), emp.interestDomains?.join(" ")]
      .filter(Boolean)
      .join(" ");
    if (!profile.trim()) continue;
    const score = await semanticSimilarity(profile, jobText);
    if (score >= 0.35) await notifyEmployeeJobMatch(emp._id, job, score);
  }
};

// exports.getJobs = async (req, res, next) => {
//   try {
//     const {
//       search,
//       location,
//       skills,
//       salaryMin,
//       salaryMax,
//       workMode,
//       employmentType,
//       page = 1,
//       limit = 10,
//       sort = "-createdAt",
//     } = req.query;
//     const q = { status: "Active" };
//     if (search) q.$text = { $search: search };
//     if (location) q.location = { $regex: location, $options: "i" };
//     if (workMode) q.workMode = workMode;
//     if (employmentType) q.employmentType = employmentType;
//     if (salaryMin) q["salaryRange.min"] = { $gte: Number(salaryMin) };
//     if (salaryMax) q["salaryRange.max"] = { $lte: Number(salaryMax) };
//     if (skills)
//       q.skills = {
//         $in: skills.split(",").map((s) => new RegExp(s.trim(), "i")),
//       };
//     const total = await Job.countDocuments(q);
//     const jobs = await Job.find(q)
//       .populate("employer", "fullName company")
//       .sort(sort)
//       .skip((page - 1) * limit)
//       .limit(Number(limit));
//     res.json({
//       success: true,
//       jobs,
//       pagination: {
//         total,
//         page: Number(page),
//         limit: Number(limit),
//         pages: Math.ceil(total / limit),
//       },
//     });
//   } catch (err) {
//     next(err);
//   }
// };

exports.getJobs = async (req, res, next) => {
  try {
    // =========================
    // GET QUERY PARAMS
    // =========================

    const {
      search,
      location,
      skills,
      salaryMin,
      salaryMax,
      workMode,
      employmentType,
      page = 1,
      limit = 10,
      sort = "-createdAt",
    } = req.query;

    // BASE QUERY
    const query = {
      status: "Active",
    };

    // JOB TITLE SEARCH
    // CASE INSENSITIVE
    // PARTIAL MATCH
    if (search?.trim()) {
      query.title = {
        $regex: search.trim(),
        $options: "i",
      };
    }

    // LOCATION FILTER
    if (location?.trim()) {
      query.location = {
        $regex: location.trim(),
        $options: "i",
      };
    }

    // WORK MODE FILTER
    if (workMode) {
      query.workMode = workMode;
    }

    // EMPLOYMENT TYPE FILTER
    if (employmentType) {
      query.employmentType = employmentType;
    }

    // SALARY FILTER
    if (salaryMin) {
      query["salaryRange.min"] = {
        $gte: Number(salaryMin),
      };
    }

    if (salaryMax) {
      query["salaryRange.max"] = {
        $lte: Number(salaryMax),
      };
    }

    // =========================
    // SKILLS FILTER
    // =========================

    if (skills?.trim()) {
      const skillsArray = skills
        .split(",")
        .map((skill) => skill.trim().toLowerCase())
        .filter(Boolean);

      query.skills = {
        $in: skillsArray.map((skill) => new RegExp(`^${skill}$`, "i")),
      };
    }

    // PAGINATION
    const pageNumber = Math.max(1, Number(page));

    const limitNumber = Math.max(1, Number(limit));

    const skip = (pageNumber - 1) * limitNumber;

    // TOTAL JOB COUNT
    const total = await Job.countDocuments(query);

    // GET JOBS
    const jobs = await Job.find(query)

      .populate("employer", "fullName company")

      .sort(sort)

      .skip(skip)

      .limit(limitNumber);

    // =========================
    // RESPONSE
    // =========================

    return res.status(200).json({
      success: true,

      jobs,

      pagination: {
        total,

        page: pageNumber,

        limit: limitNumber,

        pages: Math.ceil(total / limitNumber),
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getJob = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id).populate(
      "employer",
      "fullName company",
    );
    if (!job)
      return res.status(404).json({ success: false, message: "Not found" });
    res.json({ success: true, job });
  } catch (err) {
    next(err);
  }
};

exports.getMyJobs = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const q = { employer: req.user._id };
    if (status) q.status = status;
    const total = await Job.countDocuments(q);
    const jobs = await Job.find(q)
      .sort("-createdAt")
      .skip((page - 1) * limit)
      .limit(Number(limit));
    res.json({
      success: true,
      jobs,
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

// exports.updateJob = async (req, res, next) => {
//   try {
//     const job = await Job.findOne({
//       _id: req.params.id,
//       employer: req.user._id,
//     });
//     if (!job)
//       return res.status(404).json({ success: false, message: "Not found" });
//     const fields = [
//       "title",
//       "employmentType",
//       "experienceRequired",
//       "skills",
//       "description",
//       "responsibilities",
//       "qualifications",
//       "location",
//       "workMode",
//       "deadline",
//       "status",
//     ];
//     fields.forEach((f) => {
//       if (req.body[f] !== undefined) job[f] = req.body[f];
//     });
//     if (req.body.salaryMin || req.body.salaryMax)
//       job.salaryRange = {
//         min: req.body.salaryMin || job.salaryRange.min,
//         max: req.body.salaryMax || job.salaryRange.max,
//       };
//     await job.save();
//     res.json({ success: true, message: "Updated", job });
//   } catch (err) {
//     next(err);
//   }
// };

exports.updateJob = async (req, res, next) => {
  try {
    const job = await Job.findOne({
      _id: req.params.id,
      employer: req.user._id,
    });

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Not found",
      });
    }

    const fields = [
      "title",
      "employmentType",
      "experienceRequired",
      "skills",
      "description",
      "responsibilities",
      "qualifications",
      "location",
      "workMode",
      "deadline",
      "status",
    ];

    fields.forEach((f) => {
      if (req.body[f] !== undefined) {
        job[f] = req.body[f];
      }
    });

    // Salary Validation
    const minSalary = parseInt(salaryMin);
    const maxSalary = parseInt(salaryMax);

    if (!isNaN(minSalary) && !isNaN(maxSalary)) {
      if (maxSalary <= minSalary) {
        return res.status(400).json({
          success: false,
          message: "Maximum salary must be greater than minimum salary",
        });
      }

      if (maxSalary - minSalary < 1000) {
        return res.status(400).json({
          success: false,
          message:
            "Maximum salary must be at least 1000 greater than minimum salary",
        });
      }
    }

    // Update salary
    if (req.body.salaryMin || req.body.salaryMax) {
      job.salaryRange = {
        min: minSalary,
        max: maxSalary,
      };
    }

    await job.save();

    res.json({
      success: true,
      message: "Updated",
      job,
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteJob = async (req, res, next) => {
  try {
    const job = await Job.findOneAndDelete({
      _id: req.params.id,
      employer: req.user._id,
    });
    if (!job)
      return res.status(404).json({ success: false, message: "Not found" });
    res.json({ success: true, message: "Deleted" });
  } catch (err) {
    next(err);
  }
};

exports.toggleJobStatus = async (req, res, next) => {
  try {
    const job = await Job.findOne({
      _id: req.params.id,
      employer: req.user._id,
    });
    if (!job)
      return res.status(404).json({ success: false, message: "Not found" });
    job.status = job.status === "Active" ? "Closed" : "Active";
    await job.save();
    res.json({ success: true, job });
  } catch (err) {
    next(err);
  }
};

exports.getRecommendedJobs = async (req, res, next) => {
  try {
    const jobs = await Job.find({ status: "Active" })
      .populate("employer", "fullName company")
      .limit(50);
    const scored = await matchEmployeeToJobs(req.user, jobs);
    const result = scored
      .filter(({ score }) => score >= 0.15)
      .slice(0, 20)
      .map(({ job, score }) => ({
        ...job.toObject(),
        matchScore: Math.round(score * 100),
      }));
    res.json({ success: true, jobs: result });
  } catch (err) {
    next(err);
  }
};

exports.getEmployerAnalytics = async (req, res, next) => {
  try {
    const id = req.user._id;
    const [total, active, closed, apps] = await Promise.all([
      Job.countDocuments({ employer: id }),
      Job.countDocuments({ employer: id, status: "Active" }),
      Job.countDocuments({ employer: id, status: "Closed" }),
      Application.find({ employer: id }).select("status"),
    ]);
    const counts = apps.reduce((a, ap) => {
      a[ap.status] = (a[ap.status] || 0) + 1;
      return a;
    }, {});
    res.json({
      success: true,
      analytics: {
        totalJobs: total,
        activeJobs: active,
        closedJobs: closed,
        totalApplicants: apps.length,
        ...counts,
      },
    });
  } catch (err) {
    next(err);
  }
};
