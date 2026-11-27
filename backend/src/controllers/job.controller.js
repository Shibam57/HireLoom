const Job = require('../models/Job.model');
const Application = require('../models/Application.model');
const Employee = require('../models/Employee.model');
const V = require('../utils/validation');
const { getEmbedding, matchEmployeeToJobs, semanticSimilarity } = require('../ai/semantic.service');
const { notifyEmployeeJobMatch } = require('../services/notification.service');
const statuses = ['Active', 'Closed'], modes = ['Remote', 'Hybrid', 'Onsite'], types = ['Full-time', 'Part-time', 'Contract', 'Internship', 'Freelance'];
const available = () => ({ status: 'Active', $or: [{ deadline: null }, { deadline: { $gte: new Date() } }] });
const amount = (v, name) => { if (v === null || v === '')
    return null; if ((typeof v !== 'number' && typeof v !== 'string') || !Number.isFinite(Number(v)) || Number(v) < 0)
    throw V.bad(`Invalid ${name}`); return Number(v); };
const applyFields = (job, b, creating = false) => {
    for (const [key, max] of Object.entries({ title: 200, description: 20000, location: 200, experienceRequired: 200 }))
        if (creating || b[key] !== undefined)
            job[key] = V.text(b[key], key, { required: key !== 'experienceRequired', max });
    for (const [key, allowed] of Object.entries({ employmentType: types, workMode: modes }))
        if (creating || b[key] !== undefined)
            job[key] = V.enumValue(b[key], allowed, key);
    for (const key of ['skills', 'responsibilities', 'qualifications'])
        if (creating || b[key] !== undefined)
            job[key] = V.list(b[key], { lower: key === 'skills', separator: key === 'skills' ? ',' : '\n' });
    if (b.deadline !== undefined) {
        const d = b.deadline ? new Date(typeof b.deadline === "string" && /^\d{4}-\d{2}-\d{2}$/.test(b.deadline) ? `${b.deadline}T23:59:59.999Z` : b.deadline) : null;
        if (d && !Number.isFinite(d.getTime()))
            throw V.bad('Invalid deadline');
        job.deadline = d;
    }
    if (b.status !== undefined)
        job.status = V.enumValue(b.status, statuses, 'status');
    const range = job.salaryRange || {};
    if (b.salaryMin !== undefined || b.salaryMax !== undefined || b.currency !== undefined) {
        const min = b.salaryMin !== undefined ? amount(b.salaryMin, 'minimum salary') : range.min;
        const max = b.salaryMax !== undefined ? amount(b.salaryMax, 'maximum salary') : range.max;
        if (min != null && max != null && max < min)
            throw V.bad('Maximum salary must be greater than or equal to minimum salary');
        const currency = b.currency !== undefined ? V.text(b.currency, 'currency', { required: true, max: 3 }).toUpperCase() : range.currency || 'USD';
        if (!/^[A-Z]{3}$/.test(currency))
            throw V.bad('Invalid currency');
        job.salaryRange = { min, max, currency };
    }
};
const jobText = j => [j.title, j.description, ...(j.skills || [])].join(' ');
const updateEmbedding = async (job) => { const embedding = await getEmbedding(jobText(job)); if (embedding)
    await Job.updateOne({ _id: job._id, updatedAt: job.updatedAt }, { $set: { embedding } }, { timestamps: false }); };
const notifyMatchingEmployees = async (job) => { for await (const emp of Employee.find({ isActive: true }).select('skills interestDomains').cursor()) {
    const profile = [emp.skills?.join(' '), emp.interestDomains?.join(' ')].filter(Boolean).join(' ');
    if (!profile.trim())
        continue;
    const score = await semanticSimilarity(profile, jobText(job));
    if (score >= 0.35)
        await notifyEmployeeJobMatch(emp._id, job, score);
} };
const background = promise => promise.catch(e => console.error('Background job failed:', e.name));
exports.createJob = async (req, res, next) => { try {
    const job = new Job({ employer: req.user._id, companyName: req.user.company.name });
    applyFields(job, req.body, true);
    await job.save();
    res.status(201).json({ success: true, message: 'Job posted', job });
    background(updateEmbedding(job));
    if (job.status === 'Active')
        background(notifyMatchingEmployees(job));
}
catch (e) {
    next(e);
} };
exports.getJobs = async (req, res, next) => { try {
    const b = req.query, { page, limit } = V.pagination(b);
    const query = available();
    const search = V.text(b.search, 'search', { max: 200 }), location = V.text(b.location, 'location', { max: 200 });
    if (search)
        query.title = { $regex: V.escapeRegex(search), $options: 'i' };
    if (location)
        query.location = { $regex: V.escapeRegex(location), $options: 'i' };
    if (b.workMode)
        query.workMode = V.enumValue(b.workMode, modes, 'work mode');
    if (b.employmentType)
        query.employmentType = V.enumValue(b.employmentType, types, 'employment type');
    if (b.salaryMin !== undefined && b.salaryMin !== '')
        query['salaryRange.min'] = { $gte: amount(b.salaryMin, 'minimum salary') };
    if (b.salaryMax !== undefined && b.salaryMax !== '')
        query['salaryRange.max'] = { $lte: amount(b.salaryMax, 'maximum salary') };
    if (b.skills) {
        const skills = V.list(b.skills, { lower: true });
        if (skills.length)
            query.skills = { $in: skills.map(s => new RegExp(`^${V.escapeRegex(s)}$`, 'i')) };
    }
    const sort = V.sortBy(b.sort, ['createdAt', 'updatedAt', 'title', 'applicantCount', 'salaryRange.min', 'salaryRange.max', 'deadline'], '-createdAt');
    const [total, jobs] = await Promise.all([Job.countDocuments(query), Job.find(query).populate('employer', 'fullName company').sort(sort).skip((page - 1) * limit).limit(limit)]);
    res.json({ success: true, jobs, pagination: { total, page, limit, pages: Math.ceil(total / limit) } });
}
catch (e) {
    next(e);
} };
exports.getJob = async (req, res, next) => { try {
    const job = await Job.findById(V.id(req.params.id)).populate('employer', 'fullName company');
    if (!job)
        throw V.bad('Not found', 404);
    res.json({ success: true, job });
}
catch (e) {
    next(e);
} };
exports.getMyJobs = async (req, res, next) => { try {
    const { page, limit } = V.pagination(req.query);
    const q = { employer: req.user._id };
    if (req.query.status)
        q.status = V.enumValue(req.query.status, statuses, 'status');
    const [total, jobs] = await Promise.all([Job.countDocuments(q), Job.find(q).sort('-createdAt').skip((page - 1) * limit).limit(limit)]);
    res.json({ success: true, jobs, pagination: { total, page, limit, pages: Math.ceil(total / limit) } });
}
catch (e) {
    next(e);
} };
exports.updateJob = async (req, res, next) => { try {
    const job = await Job.findOne({ _id: V.id(req.params.id), employer: req.user._id });
    if (!job)
        throw V.bad('Not found', 404);
    const old = jobText(job);
    applyFields(job, req.body);
    if (old !== jobText(job))
        job.embedding = [];
    await job.save();
    res.json({ success: true, message: 'Updated', job });
    if (old !== jobText(job))
        background(updateEmbedding(job));
}
catch (e) {
    next(e);
} };
exports.deleteJob = async (req, res, next) => { try {
    const q = { _id: V.id(req.params.id), employer: req.user._id };
    const job = await Job.findOne(q);
    if (!job)
        throw V.bad('Not found', 404);
    if (await Application.exists({ job: job._id }))
        throw V.bad('Job has applications; close it instead to preserve application history', 409);
    await Job.deleteOne({ ...q, applicantCount: 0 });
    if (await Job.exists(q))
        throw V.bad('Job has applications; close it instead', 409);
    await Employee.updateMany({ savedJobs: job._id }, { $pull: { savedJobs: job._id } });
    res.json({ success: true, message: 'Deleted' });
}
catch (e) {
    next(e);
} };
exports.toggleJobStatus = async (req, res, next) => { try {
    const job = await Job.findOne({ _id: V.id(req.params.id), employer: req.user._id });
    if (!job)
        throw V.bad('Not found', 404);
    job.status = job.status === 'Active' ? 'Closed' : 'Active';
    await job.save();
    res.json({ success: true, job });
}
catch (e) {
    next(e);
} };
exports.getRecommendedJobs = async (req, res, next) => { try {
    const jobs = await Job.find(available()).populate('employer', 'fullName company').sort('-createdAt').limit(50);
    const scored = await matchEmployeeToJobs(req.user, jobs);
    res.json({ success: true, jobs: scored.filter(x => x.score >= 0.15).slice(0, 20).map(({ job, score }) => ({ ...job.toObject(), matchScore: Math.round(score * 100) })) });
}
catch (e) {
    next(e);
} };
exports.getEmployerAnalytics = async (req, res, next) => { try {
    const employer = req.user._id;
    const [total, active, closed, apps] = await Promise.all([Job.countDocuments({ employer }), Job.countDocuments({ employer, status: 'Active' }), Job.countDocuments({ employer, status: 'Closed' }), Application.aggregate([{ $match: { employer } }, { $group: { _id: '$status', count: { $sum: 1 } } }])]);
    const counts = { Pending: 0, Shortlisted: 0, Hired: 0, Rejected: 0 };
    for (const a of apps)
        counts[a._id] = a.count;
    res.json({ success: true, analytics: { totalJobs: total, activeJobs: active, closedJobs: closed, totalApplicants: apps.reduce((n, a) => n + a.count, 0), ...counts } });
}
catch (e) {
    next(e);
} };
