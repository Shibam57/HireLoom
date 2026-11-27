require('dotenv').config();
const mongoose = require('mongoose');
const Employer = require('../models/Employer.model');
const Employee = require('../models/Employee.model');
const Job = require('../models/Job.model');

const connectDB = async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/jobplatform');
};

const seed = async () => {
  await connectDB();
  await Promise.all([Employer.deleteMany(), Employee.deleteMany(), Job.deleteMany()]);

  const employer = await Employer.create({
    fullName: 'John Smith', email: 'employer@demo.com', mobile: '+1234567890', password: 'password123',
    company: { name: 'TechCorp Inc.', website: 'https://techcorp.com', description: 'Leading software development company.', location: 'San Francisco, CA' },
  });

  await Employee.create({
    fullName: 'Jane Doe', email: 'employee@demo.com', mobile: '+1987654321', password: 'password123',
    currentAddress: 'New York, NY', dateOfBirth: new Date('1995-06-15'),
    skills: ['JavaScript','React','Node.js','MongoDB','TypeScript','HTML','CSS'],
    interestDomains: ['Web Development','Full Stack','Frontend'],
    experience: [{ title: 'Frontend Developer', company: 'WebAgency', duration: '2 years', description: 'Built React applications and REST API integrations.' }],
    education: [{ degree: 'B.Tech Computer Science', institution: 'State University', year: '2020' }],
  });

  const jobs = [
    { employer: employer._id, companyName: 'TechCorp Inc.', title: 'Senior React Developer', employmentType: 'Full-time', experienceRequired: '3-5 years', salaryRange: { min: 80000, max: 120000 }, skills: ['React','JavaScript','TypeScript','Redux','Node.js'], description: 'Build modern web applications with React and TypeScript.', responsibilities: ['Build UI components','Code reviews','Collaborate with backend'], qualifications: ['3+ years React','Strong JS skills'], location: 'San Francisco, CA', workMode: 'Hybrid', deadline: new Date(Date.now()+30*86400000) },
    { employer: employer._id, companyName: 'TechCorp Inc.', title: 'Backend Node.js Engineer', employmentType: 'Full-time', experienceRequired: '2-4 years', salaryRange: { min: 70000, max: 100000 }, skills: ['Node.js','Express','MongoDB','REST API','Docker'], description: 'Build scalable APIs and microservices.', responsibilities: ['Design RESTful APIs','Database optimization','CI/CD'], qualifications: ['2+ years Node.js','MongoDB experience'], location: 'Remote', workMode: 'Remote' },
    { employer: employer._id, companyName: 'TechCorp Inc.', title: 'Full Stack Web Developer', employmentType: 'Full-time', experienceRequired: '2-5 years', salaryRange: { min: 75000, max: 110000 }, skills: ['React','Node.js','MongoDB','Express','JavaScript'], description: 'Work across the full MERN stack.', responsibilities: ['Frontend & backend development','Database design'], qualifications: ['MERN stack experience'], location: 'New York, NY', workMode: 'Onsite' },
    { employer: employer._id, companyName: 'TechCorp Inc.', title: 'DevOps Engineer', employmentType: 'Full-time', experienceRequired: '3+ years', salaryRange: { min: 90000, max: 130000 }, skills: ['Docker','Kubernetes','AWS','Linux','CI/CD','Terraform'], description: 'Manage our cloud infrastructure and deployment pipelines.', responsibilities: ['Maintain K8s clusters','Automate deployments'], qualifications: ['AWS certified preferred'], location: 'Remote', workMode: 'Remote' },
    { employer: employer._id, companyName: 'TechCorp Inc.', title: 'Data Analyst / Business Intelligence', employmentType: 'Full-time', experienceRequired: '2-4 years', salaryRange: { min: 65000, max: 95000 }, skills: ['Python','SQL','Power BI','Tableau','Excel','Pandas'], description: 'Analyze business data and build dashboards.', responsibilities: ['Build BI dashboards','Data pipeline maintenance'], qualifications: ['SQL proficiency','Python experience'], location: 'Chicago, IL', workMode: 'Hybrid' },
  ];
  await Job.insertMany(jobs);

  console.log('\n✅ Seed data created!');
  console.log('📧 Employer: employer@demo.com / password123');
  console.log('📧 Employee: employee@demo.com / password123\n');
  process.exit(0);
};

seed().catch(e => { console.error(e); process.exit(1); });
