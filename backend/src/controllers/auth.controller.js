const Employer = require("../models/Employer.model");
const Employee = require("../models/Employee.model");
const formateSkills = require("../utils/formatSkills");
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  setRefreshTokenCookie,
  clearRefreshTokenCookie,
} = require("../utils/jwt.utils");

const issueTokens = async (user, role, res) => {
  const payload = { id: user._id, role };
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);
  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: false });
  setRefreshTokenCookie(res, refreshToken);
  return accessToken;
};

// exports.registerEmployer = async (req, res, next) => {
//   try {
//     const {
//       fullName,
//       email,
//       mobile,
//       password,
//       companyName,
//       companyWebsite,
//       companyDescription,
//       companyLocation,
//     } = req.body;
//     if (await Employer.findOne({ email }))
//       return res
//         .status(409)
//         .json({ success: false, message: "Email already registered" });
//     const employer = await Employer.create({
//       fullName,
//       email,
//       mobile,
//       password,
//       company: {
//         name: companyName,
//         website: companyWebsite,
//         description: companyDescription,
//         location: companyLocation,
//         logo: req.file?.path || null,
//       },
//     });
//     const accessToken = await issueTokens(employer, "employer", res);
//     res
//       .status(201)
//       .json({
//         success: true,
//         message: "Registered successfully",
//         accessToken,
//         user: employer,
//         role: "employer",
//       });
//   } catch (err) {
//     next(err);
//   }
// };

exports.registerEmployer = async (req, res, next) => {
  try {
    const {
      fullName,
      email,
      mobile,
      password,
      confirmPassword,
      companyName,
      companyWebsite,
      companyDescription,
      companyLocation,
    } = req.body;

    // normalized company name to lowercase for consistent validation
    const normalizedCompanyName = companyName.trim().toLowerCase();

    // REQUIRED FIELDS
    if (
      !fullName ||
      !email ||
      !mobile ||
      !password ||
      !confirmPassword ||
      !companyName
    ) {
      return res.status(400).json({
        success: false,
        message: "All required fields must be filled",
      });
    }

    // FULL NAME VALIDATION
    const fullNameRegex = /^[A-Za-z\s]+$/;

    if (!fullNameRegex.test(fullName.trim())) {
      return res.status(400).json({
        success: false,
        message: "Full name should contain only alphabets",
      });
    }

    if (fullName.trim().length < 3) {
      return res.status(400).json({
        success: false,
        message: "Full name must be at least 3 characters long",
      });
    }

    // EMAIL VALIDATION
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Invalid email address",
      });
    }

    // INDIAN MOBILE VALIDATION
    const mobileRegex = /^[6-9]\d{9}$/;

    if (!mobileRegex.test(mobile)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Indian mobile number",
      });
    }

    // PASSWORD VALIDATION
    const passwordRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&^#])[A-Za-z\d@$!%*?&^#]{6,}$/;

    if (!passwordRegex.test(password)) {
      return res.status(400).json({
        success: false,
        message:
          "Password must contain uppercase, lowercase, number and special character and minimum length 6",
      });
    }

    // CONFIRM PASSWORD
    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Password and confirm password do not match",
      });
    }

    // COMPANY NAME VALIDATION
    if (companyName.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: "Company name must be at least 2 characters long",
      });
    }

    // Email exists
    const existingEmail = await Employer.findOne({
      email: email.toLowerCase().trim(),
    });

    if (existingEmail) {
      return res.status(409).json({
        success: false,
        message: "Email already registered",
      });
    }

    // Company exists
    const existingCompany = await Employer.findOne({
      companyNameLower: normalizedCompanyName,
    });

    if (existingCompany) {
      return res.status(409).json({
        success: false,
        message: "Company already registered",
      });
    }

    // Create employer
    const employer = await Employer.create({
      fullName: fullName.trim(),

      email: email.toLowerCase().trim(),

      mobile,

      password,

      company: {
        name: companyName.trim(),

        website: companyWebsite,

        description: companyDescription,

        location: companyLocation,

        logo: req.file?.path || null,
      },
      companyNameLower: normalizedCompanyName,
    });

    // ISSUE TOKENS

    const accessToken = await issueTokens(employer, "employer", res);

    return res.status(201).json({
      success: true,

      message: "Registered successfully",

      accessToken,

      user: employer,

      role: "employer",
    });
  } catch (err) {
    next(err);
  }
};

exports.loginEmployer = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const employer = await Employer.findOne({ email }).select("+password");
    if (!employer || !(await employer.comparePassword(password)))
      return res
        .status(401)
        .json({ success: false, message: "Invalid credentials" });
    if (!employer.isActive)
      return res
        .status(403)
        .json({ success: false, message: "Account deactivated" });
    const accessToken = await issueTokens(employer, "employer", res);
    res.json({
      success: true,
      message: "Login successful",
      accessToken,
      user: employer,
      role: "employer",
    });
  } catch (err) {
    next(err);
  }
};

exports.registerEmployee = async (req, res, next) => {
  try {
    const {
      fullName,
      email,
      mobile,
      password,
      currentAddress,
      dateOfBirth,
      skills,
      interestDomains,
    } = req.body;
    if (await Employee.findOne({ email }))
      return res
        .status(409)
        .json({ success: false, message: "Email already registered" });
    const employee = await Employee.create({
      fullName,
      email,
      mobile,
      password,
      currentAddress,
      dateOfBirth,
      // skills: skills
      //   ? Array.isArray(skills)
      //     ? skills
      //     : skills.split(",").map((s) => s.trim())
      //   : [],
      skills: formateSkills(skills),
      interestDomains: interestDomains
        ? Array.isArray(interestDomains)
          ? interestDomains
          : interestDomains.split(",").map((s) => s.trim())
        : [],
    });
    const accessToken = await issueTokens(employee, "employee", res);
    res.status(201).json({
      success: true,
      message: "Account created",
      accessToken,
      user: employee,
      role: "employee",
    });
  } catch (err) {
    next(err);
  }
};

exports.loginEmployee = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const employee = await Employee.findOne({ email }).select("+password");
    if (!employee || !(await employee.comparePassword(password)))
      return res
        .status(401)
        .json({ success: false, message: "Invalid credentials" });
    const accessToken = await issueTokens(employee, "employee", res);
    res.json({
      success: true,
      message: "Login successful",
      accessToken,
      user: employee,
      role: "employee",
    });
  } catch (err) {
    next(err);
  }
};

exports.refreshToken = async (req, res, next) => {
  try {
    const token = req.cookies.refreshToken;
    if (!token)
      return res
        .status(401)
        .json({ success: false, message: "No refresh token" });
    const decoded = verifyRefreshToken(token);
    let user =
      decoded.role === "employer"
        ? await Employer.findById(decoded.id).select("+refreshToken")
        : await Employee.findById(decoded.id).select("+refreshToken");
    if (!user || user.refreshToken !== token)
      return res
        .status(401)
        .json({ success: false, message: "Invalid refresh token" });
    const accessToken = await issueTokens(user, decoded.role, res);
    res.json({ success: true, accessToken, role: decoded.role });
  } catch (err) {
    next(err);
  }
};

// exports.logout = async (req, res, next) => {
//   try {
//     req.user.refreshToken = null;
//     await req.user.save({ validateBeforeSave: false });
//     clearRefreshTokenCookie(res);
//     res.json({ success: true, message: "Logged out" });
//   } catch (err) {
//     next(err);
//   }
// };

exports.logout = async (
  req,
  res
) => {

  try {

    const Model =
      req.userRole ===
      "employer"

        ? Employer
        : Employee;

    await Model.findByIdAndUpdate(
      req.user._id,
      {
        refreshToken: null,
      }
    );

    clearRefreshTokenCookie(
      res
    );

    return res.json({
      success: true,

      message:
        "Logged out",
    });

  } catch (err) {

    console.error(
      "Logout Error:",
      err
    );

    return res.status(500).json({
      success: false,

      message:
        "Logout failed",
    });
  }
};


exports.getMe = (req, res) =>
  res.json({ success: true, user: req.user, role: req.userRole });
