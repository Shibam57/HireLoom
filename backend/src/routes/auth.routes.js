// const router = require("express").Router();
// const { protect } = require("../middlewares/auth.middleware");
// const {
//   registerEmployer,
//   loginEmployer,
//   registerEmployee,
//   loginEmployee,
//   refreshToken,
//   logout,
//   getMe,
// } = require("../controllers/auth.controller");
// const { uploadImage } = require("../config/cloudinary");
// router.post(
//   "/employer/register",
//   uploadImage.single("companyLogo"),
//   registerEmployer,
// );
// router.post("/employer/login", loginEmployer);
// router.post("/employee/register", registerEmployee);
// router.post("/employee/login", loginEmployee);
// router.post("/refresh", refreshToken);
// router.post("/logout", protect, logout);
// router.get("/me", protect, getMe);
// module.exports = router;


const router = require("express").Router();
const { protect } = require("../middlewares/auth.middleware");
const {
  registerEmployer,
  loginEmployer,
  registerEmployee,
  loginEmployee,
  refreshToken,
  logout,
  getMe,
} = require("../controllers/auth.controller");
const { uploadImage } = require("../config/cloudinary");
router.post(
  "/employer/register",
  uploadImage.single("companyLogo"),
  registerEmployer,
);
router.post("/employer/login", loginEmployer);
router.post("/employee/register", registerEmployee);
router.post("/employee/login", loginEmployee);
router.post("/refresh", refreshToken);
router.post("/logout", protect, logout);
router.get("/me", protect, getMe);
module.exports = router;