const mongoose = require("mongoose")

const connectDB = async () => {
  try {

    if (!process.env.MONGO_URI) {
      console.log("❌ MONGO_URI not found")
      process.exit(1)
    }

    const conn = await mongoose.connect(process.env.MONGO_URI)

    console.log("✅ MongoDB Connected")
    console.log("DB:", conn.connection.name)

  } catch (error) {
    console.log("❌ Mongo Error:", error.message)
    process.exit(1)
  }
}

module.exports = connectDB