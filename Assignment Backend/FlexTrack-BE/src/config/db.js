// // // const mongoose = require("mongoose");

// // // const connectDB = async () => {
// // //   try {
// // //     const conn = await mongoose.connect(process.env.MONGODB_URI, {
// // //       useNewUrlParser: true,
// // //       useUnifiedTopology: true,
// // //     });

// // //     console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
// // //     console.log(`📊 Database: ${conn.connection.name}`);
// // //   } catch (error) {
// // //     console.error(`❌ Error connecting to MongoDB: ${error.message}`);
// // //     process.exit(1);
// // //   }
// // // };

// // // module.exports = connectDB;

// // const mongoose = require("mongoose");

// // const connectDB = async () => {
// //   try {
// //     const conn = await mongoose.connect(process.env.MONGODB_URI);

// //     console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
// //     console.log(`📊 Database: ${conn.connection.name}`);
// //   } catch (error) {
// //     console.error(`❌ Error connecting to MongoDB: ${error.message}`);
// //     process.exit(1);
// //   }
// // };

// // module.exports = connectDB;
// const mongoose = require("mongoose");

// const connectDB = async () => {
//   try {
//     const conn = await mongoose.connect(process.env.MONGO_URI);

//     console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
//     console.log(`📊 Database: ${conn.connection.name}`);
//   } catch (error) {
//     console.error(`❌ Error connecting to MongoDB: ${error.message}`);
//     process.exit(1);
//   }
// };

// module.exports = connectDB;

const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    // Set timeout options
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 30000, // Increase timeout to 30 seconds
      socketTimeoutMS: 45000,
    });

    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    console.log(`📊 Database: ${conn.connection.name}`);
  } catch (error) {
    console.error(`❌ Error connecting to MongoDB: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
