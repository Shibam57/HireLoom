const cloudinary = require('cloudinary').v2;
const multer = require('multer');
const { randomUUID } = require('node:crypto');
const { bad } = require('../utils/validation');
cloudinary.config({ cloud_name: process.env.CLOUDINARY_CLOUD_NAME, api_key: process.env.CLOUDINARY_API_KEY, api_secret: process.env.CLOUDINARY_API_SECRET, secure: true });
const formats = { 'application/pdf': 'pdf', 'application/msword': 'doc', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const valid = (b, ext) => { const hex = b.subarray(0, 8).toString('hex'); return ({ pdf: () => b.subarray(0, 5).toString() === '%PDF-', doc: () => hex === 'd0cf11e0a1b11ae1', docx: () => hex.startsWith('504b0304') && b.includes(Buffer.from('word/')), jpg: () => hex.startsWith('ffd8ff'), png: () => hex === '89504e470d0a1a0a', webp: () => b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP' })[ext]?.(); };
const uploader = (kind, max) => ({ single: field => { const allowed = kind === 'raw' ? ['pdf', 'doc', 'docx'] : ['jpg', 'png', 'webp']; const parse = multer({ storage: multer.memoryStorage(), limits: { fileSize: max, files: 1, fields: 50, fieldSize: 100000, parts: 51 }, fileFilter: (req, file, cb) => allowed.includes(formats[file.mimetype]) ? cb(null, true) : cb(bad('Unsupported file type')) }).single(field); return (req, res, next) => parse(req, res, async (err) => { if (err)
        return next(err); if (!req.file)
        return next(); try {
        const ext = formats[req.file.mimetype];
        if (!valid(req.file.buffer, ext))
            throw bad('File content does not match its type');
        if (!['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'].every(k => process.env[k]))
            throw bad('File uploads are not configured', 503);
        const options = { folder: kind === 'raw' ? 'jobplatform/resumes' : 'jobplatform/images', resource_type: kind, public_id: randomUUID() + (kind === 'raw' ? `.${ext}` : ''), overwrite: false };
        const result = await new Promise((resolve, reject) => { const stream = cloudinary.uploader.upload_stream(options, (error, value) => error ? reject(error) : resolve(value)); stream.end(req.file.buffer); });
        req.file.path = result.secure_url;
        req.file.filename = result.public_id;
        delete req.file.buffer;
        res.once('finish', () => { if (res.statusCode >= 400 && !req.file.committed)
            cloudinary.uploader.destroy(result.public_id, { resource_type: kind }).catch(() => { }); });
        next();
    }
    catch (e) {
        next(e);
    } }); } });
exports.uploadResume = uploader('raw', 5 * 1024 * 1024);
exports.uploadImage = uploader('image', 2 * 1024 * 1024);
exports.cloudinary = cloudinary;
