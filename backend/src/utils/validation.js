const bad = (message, statusCode = 400) => Object.assign(new Error(message), { statusCode });
const text = (value, name, { required = false, max = 1000 } = {}) => {
    if (value == null || value === '') {
        if (required)
            throw bad(`${name} is required`);
        return '';
    }
    if (typeof value !== 'string' || value.trim().length > max || (required && !value.trim()))
        throw bad(`Invalid ${name}`);
    return value.trim();
};
const email = value => { const v = text(value, 'email', { required: true, max: 254 }).toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))
    throw bad('Invalid email address'); return v; };
const password = value => { if (typeof value !== 'string' || value.length < 6 || Buffer.byteLength(value) > 72)
    throw bad('Password must contain at least 6 characters and at most 72 bytes'); return value; };
const mobile = value => { const v = text(value, 'mobile', { required: true, max: 20 }); if (!/^[6-9]\d{9}$/.test(v))
    throw bad('Invalid Indian mobile number'); return v; };
const id = value => { if (typeof value !== 'string' || !/^[a-f\d]{24}$/i.test(value))
    throw bad('Invalid ID'); return value; };
const list = (value, { lower = false, separator = ',' } = {}) => {
    if (value == null || value === '')
        return [];
    const a = Array.isArray(value) ? value : [value];
    if (a.length > 100 || a.some(v => typeof v !== 'string'))
        throw bad('Invalid list');
    const out = a.flatMap(v => v.split(separator)).map(v => text(v, 'list item', { max: 2000 })).filter(Boolean).map(v => lower ? v.toLowerCase() : v);
    if (out.length > 100)
        throw bad('Too many list items');
    return [...new Set(out)];
};
const pagination = (query, defaultLimit = 10) => {
    if ([query.page, query.limit].some(v => v !== undefined && typeof v !== "string" && typeof v !== "number"))
        throw bad("Invalid pagination");
    const page = Number(query.page ?? 1), limit = Number(query.limit ?? defaultLimit);
    if (!Number.isSafeInteger(page) || page < 1 || page > 100000 || !Number.isSafeInteger(limit) || limit < 1 || limit > 100)
        throw bad('Invalid pagination (limit 1–100)');
    return { page, limit };
};
const sortBy = (value, allowed, fallback) => { if (value === undefined)
    return fallback; if (typeof value !== 'string' || !allowed.includes(value.replace(/^[-+]/, '')))
    throw bad('Invalid sort field'); return value; };
const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const enumValue = (value, allowed, name) => { if (!allowed.includes(value))
    throw bad(`Invalid ${name}`); return value; };
const jsonArray = (value, name, fields) => { let parsed = value; if (typeof value === 'string') {
    try {
        parsed = JSON.parse(value);
    }
    catch {
        throw bad(`Invalid ${name} JSON`);
    }
} if (!Array.isArray(parsed) || parsed.length > 100)
    throw bad(`Invalid ${name}`); return parsed.map(item => { if (!item || typeof item !== 'object' || Array.isArray(item))
    throw bad(`Invalid ${name} item`); return Object.fromEntries(fields.filter(k => item[k] !== undefined).map(k => [k, text(item[k], k, { max: 3000 })])); }); };
module.exports = { bad, text, email, password, mobile, id, list, pagination, sortBy, escapeRegex, enumValue, jsonArray };
