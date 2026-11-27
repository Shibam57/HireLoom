// module.exports = (err, req, res, next) => {
//   let statusCode = err.statusCode || 500;
//   let message = err.message || "Internal Server Error";
//   if (err.code === 11000) {
//     message = Object.keys(err.keyValue)[0] + " already exists";
//     statusCode = 409;
//   }
//   if (err.name === "ValidationError") {
//     message = Object.values(err.errors)
//       .map((e) => e.message)
//       .join(", ");
//     statusCode = 400;
//   }
//   if (err.name === "CastError") {
//     message = "Invalid " + err.path;
//     statusCode = 400;
//   }
//   if (err.code === "LIMIT_FILE_SIZE") {
//     message = "File too large";
//     statusCode = 400;
//   }
//   res.status(statusCode).json({ success: false, message });
// };

module.exports = (
  err,
  req,
  res,
  next
) => {

  console.error(
    "ERROR:",
    err
  );

  let statusCode =
    err.statusCode || 500;

  let message =
    err.message ||
    "Internal Server Error";

  // =========================
  // MONGODB DUPLICATE KEY
  // =========================

  if (err.code === 11000) {

    const field =
      Object.keys(
        err.keyValue
      )[0];

    message =
      `${field} already exists`;

    statusCode = 409;
  }

  // =========================
  // MONGOOSE VALIDATION
  // =========================

  if (
    err.name ===
    "ValidationError"
  ) {

    message =
      Object.values(
        err.errors
      )
        .map(
          (e) => e.message
        )
        .join(", ");

    statusCode = 400;
  }

  // =========================
  // INVALID OBJECT ID
  // =========================

  if (
    err.name ===
    "CastError"
  ) {

    message =
      `Invalid ${err.path}`;

    statusCode = 400;
  }

  // =========================
  // MULTER FILE SIZE
  // =========================

  if (
    err.code ===
    "LIMIT_FILE_SIZE"
  ) {

    message =
      "File size too large";

    statusCode = 400;
  }

  // =========================
  // JWT ERRORS
  // =========================

  if (
    err.name ===
    "JsonWebTokenError"
  ) {

    message =
      "Invalid token";

    statusCode = 401;
  }

  if (
    err.name ===
    "TokenExpiredError"
  ) {

    message =
      "Token expired";

    statusCode = 401;
  }

  // =========================
  // SEND JSON RESPONSE
  // =========================

  return res.status(
    statusCode
  ).json({

    success: false,

    message,

    ...(process.env.NODE_ENV ===
      "development" && {
      stack: err.stack,
    }),
  });
};