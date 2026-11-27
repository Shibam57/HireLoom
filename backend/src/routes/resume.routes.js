const router = require("express").Router();
const { protect } = require("../middlewares/auth.middleware");
const { analyzeResume } = require("../controllers/resume.controller");
router.use(protect);
router.post("/analyze", analyzeResume);
module.exports = router;
