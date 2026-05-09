// // const { sendError } = require("../utils/response");

// // const authorize = (...roles) => {
// //   return (req, res, next) => {
// //     if (!roles.includes(req.user.userRole)) {
// //       return sendError(
// //         res,
// //         403,
// //         `User role '${req.user.userRole}' is not authorized to access this route`
// //       );
// //     }
// //     next();
// //   };
// // };

// // module.exports = { authorize };

// // const { sendError } = require("../utils/helpers");
// const { sendError } = require("../utils/response");

// const authorize = (...roles) => {
//   return (req, res, next) => {
//     if (!roles.includes(req.user.userRole)) {
//       return sendError(
//         res,
//         403,
//         `User role '${req.user.userRole}' is not authorized to access this route`
//       );
//     }
//     next();
//   };
// };

// module.exports = { authorize };

const { sendError } = require("../utils/response");

exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return sendError(res, 401, "Not authorized");
    }

    if (!roles.includes(req.user.userRole)) {
      return sendError(
        res,
        403,
        `User role '${req.user.userRole}' is not authorized to access this route`
      );
    }

    next();
  };
};
