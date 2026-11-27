const Notification = require('../models/Notification.model');
const { emitToUser } = require('../sockets/socket');

const create = async ({ 
  recipientId, 
  recipientModel, 
  type, 
  title, 
  message, 
  data, 
  link 
}) => {
  try {
    const n = await Notification.create({ 
      recipient: recipientId, 
      recipientModel, 
      type, title, message, data, link 
    });
    emitToUser(recipientId.toString(), 'notification', { notification: n.toObject() }, recipientModel.toLowerCase());
    return n;
  } catch(e) { console.error('Notification error:', e.message); }
};

exports.notifyEmployerNewApplication = (empId, job, employee) => create({
  recipientId: empId, 
  recipientModel: 'Employer', 
  type: 'NEW_APPLICATION',
  title: 'New Application', 
  message: employee.fullName + ' applied for "' + job.title + '"',
  data: { 
    jobId: job._id, 
    employeeId: employee._id 
  }, 
  link: '/employer/applications/job/' + job._id,
});

exports.notifyEmployeeStatusChange = (empId, job, status) => {
  const msgs = { 
    Shortlisted: 'You were shortlisted for "'+job.title+'"!', 
    Hired: 'You got hired for "'+job.title+'"! 🎉', 
    Rejected: 'Not selected for "'+job.title+'"', 
    Pending: '"'+job.title+'" application is under review' 
  };

  const types = { 
    Shortlisted: 'SHORTLISTED', 
    Hired: 'HIRED', 
    Rejected: 'REJECTED', 
    Pending: 'STATUS_CHANGED' 
  };

  return create({ recipientId: empId, recipientModel: 'Employee', type: types[status]||'STATUS_CHANGED',
    title: 'Application Update', message: msgs[status]||'Status: '+status,
    data: { jobId: job._id, status }, link: '/employee/applications' });
};

exports.notifyEmployeeJobMatch = (empId, job, score) => create({
  recipientId: empId, 
  recipientModel: 'Employee', 
  type: 'JOB_MATCH',
  title: 'New Job Match!', 
  message: '"'+job.title+'" matches your profile ('+Math.round(score*100)+'%)',
  data: { 
    jobId: job._id, 
    matchScore: score 
  }, 
  link: '/employee/jobs/'+job._id,
});
