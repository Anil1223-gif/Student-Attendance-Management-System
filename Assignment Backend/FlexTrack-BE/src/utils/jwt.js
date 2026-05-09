// // // const jwt = require("jsonwebtoken");

// // // const generateToken = (payload) => {
// // //   return jwt.sign(payload, process.env.JWT_SECRET, {
// // //     expiresIn: process.env.JWT_EXPIRE || "7d",
// // //   });
// // // };

// // // const verifyToken = (token) => {
// // //   try {
// // //     return jwt.verify(token, process.env.JWT_SECRET);
// // //   } catch (error) {
// // //     return null;
// // //   }
// // // };

// // // module.exports = {
// // //   generateToken,
// // //   verifyToken,
// // // };

// // const jwt = require("jsonwebtoken");

// // const generateToken = (payload) => {
// //   return jwt.sign(payload, process.env.JWT_SECRET, {
// //     expiresIn: process.env.JWT_EXPIRE || "7d",
// //   });
// // };

// // const verifyToken = (token) => {
// //   try {
// //     return jwt.verify(token, process.env.JWT_SECRET);
// //   } catch (error) {
// //     return null;
// //   }
// // };

// // module.exports = {
// //   generateToken,
// //   verifyToken,
// // };

// const jwt = require("jsonwebtoken");

// const generateToken = (payload) => {
//   return jwt.sign(
//     {
//       id: payload.id,
//       userRole: payload.userRole,
//       email: payload.email,
//     },
//     process.env.JWT_SECRET,
//     {
//       expiresIn: process.env.JWT_EXPIRE || "7d",
//     }
//   );
// };

// const verifyToken = (token) => {
//   try {
//     return jwt.verify(token, process.env.JWT_SECRET);
//   } catch (error) {
//     console.error("JWT verification error:", error);
//     return null;
//   }
// };

// module.exports = {
//   generateToken,
//   verifyToken,
// };
const jwt = require("jsonwebtoken");

const generateToken = (payload) => {
  return jwt.sign(
    {
      id: payload.id,
      userRole: payload.userRole,
      email: payload.email,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRE || "7d",
      algorithm: "HS256",
      issuer: "FlexTrack-Backend",
      audience: "FlexTrack-Client",
    }
  );
};

const verifyToken = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET, {
      issuer: "FlexTrack-Backend",
      audience: "FlexTrack-Client",
    });
  } catch (error) {
    console.error("JWT verification error:", error);
    return null;
  }
};

module.exports = {
  generateToken,
  verifyToken,
};
