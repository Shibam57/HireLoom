const { verifyAccessToken } = require("../utils/jwt.utils");
const Employer = require("../models/Employer.model");
const Employee = require("../models/Employee.model");

// exports.protect = async (req, res, next) => {
//   try {
//     const auth = req.headers.authorization;
//     if (!auth || !auth.startsWith("Bearer "))
//       return res
//         .status(401)
//         .json({ success: false, message: "Not authorized" });
//     const decoded = verifyAccessToken(auth.split(" ")[1]);
//     let user =
//       decoded.role === "employer"
//         ? await Employer.findById(decoded.id)
//         : await Employee.findById(decoded.id);
//     if (!user || !user.isActive)
//       return res
//         .status(401)
//         .json({ success: false, message: "User not found" });
//     req.user = user;
//     req.userRole = decoded.role;
//     next();
//   } catch (err) {
//     if (err.name === "TokenExpiredError")
//       return res
//         .status(401)
//         .json({
//           success: false,
//           message: "Token expired",
//           code: "TOKEN_EXPIRED",
//         });
//     return res.status(401).json({ success: false, message: "Invalid token" });
//   }
// };


// exports.requireRole =
//   (...roles) =>
//   (req, res, next) => {
//     if (!roles.includes(req.userRole))
//       return res.status(403).json({ success: false, message: "Access denied" });
//     next();
// };


exports.protect = async (req, res, next) => {
  try {
    const auth = req.headers.authorization;

    if (!auth || !auth.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,

        message: "Not authorized",
      });
    }

    const token = auth.split(" ")[1];

    let decoded;

    try {
      decoded = verifyAccessToken(token);
    } catch (err) {
      if (err.name === "TokenExpiredError") {
        return res.status(401).json({
          success: false,

          message: "Token expired",

          code: "TOKEN_EXPIRED",
        });
      }

      return res.status(401).json({
        success: false,

        message: "Invalid token",
      });
    }

    const user =
      decoded.role === "employer"
        ? await Employer.findById(decoded.id).lean()
        : await Employee.findById(decoded.id).lean();

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,

        message: "User not found",
      });
    }

    req.user = user;

    req.userRole = decoded.role;

    next();
  } catch (err) {
    console.error("Protect Middleware Error:", err);

    return res.status(500).json({
      success: false,

      message: "Authentication failed",
    });
  }
};


exports.requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.userRole)) return res.status(403).json({ success: false, message: 'Access denied' });
  next();
};


  
