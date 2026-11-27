const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const id = '0123456789abcdef01234567';
let doc;
const Job = { findOne: async () => doc };
const old = Module._load;
let c;
try {
    Module._load = function (name, ...args) { if (name === '../models/Job.model')
        return Job; if (name === '../models/Application.model' || name === '../models/Employee.model')
        return {}; if (name === '../ai/semantic.service')
        return { getEmbedding: async () => null }; if (name === '../services/notification.service')
        return {}; return old.call(this, name, ...args); };
    c = require('../src/controllers/job.controller');
}
finally {
    Module._load = old;
}
const setup = () => { doc = { _id: id, title: 'Original', description: 'Job description', skills: ['react'], salaryRange: { min: 1000, max: 5000, currency: 'INR' }, save: async () => { doc.saved = true; } }; };
const run = async (body) => { let result, error; await c.updateJob({ params: { id }, user: { _id: id }, body }, { json: value => { result = value; } }, e => { error = e; }); return { result, error }; };
test('job update without salary no longer references undefined variables', async () => { setup(); const { result, error } = await run({ title: 'Updated' }); assert.ifError(error); assert.equal(result.job.title, 'Updated'); assert.equal(doc.salaryRange.currency, 'INR'); assert(doc.saved); });
test('partial salary update preserves remaining fields', async () => { setup(); const { error } = await run({ salaryMin: 0 }); assert.ifError(error); assert.deepEqual(doc.salaryRange, { min: 0, max: 5000, currency: 'INR' }); });
test('invalid salary is rejected before save', async () => { setup(); const { error } = await run({ salaryMin: 6000 }); assert.equal(error.statusCode, 400); assert(!doc.saved); });
test('ownership-filtered missing job returns 404', async () => { doc = null; const { error } = await run({ title: 'Updated' }); assert.equal(error.statusCode, 404); });
