const mongoose = require("mongoose")

const connectDB = async () => {
  try {

    if (!process.env.MONGO_URI) {
      console.log("❌ MONGO_URI not found")
      process.exit(1)
    }

    // ⭐⭐⭐ PERFORMANCE: Connection pooling options
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      // Max connections in pool (default 5) - increase for concurrent requests
      maxPoolSize: 20,
      // Min connections to keep in pool
      minPoolSize: 5,
      // Max time to wait for a connection from pool (ms)
      maxWaitMS: 5000,
      // Socket timeout (ms) - close sockets after 30s of inactivity
      socketTimeoutMS: 30000,
      // Server selection timeout (ms)
      serverSelectionTimeoutMS: 30000,
      // Use unified topology (recommended)
      useNewUrlParser: true,
      useUnifiedTopology: true
    })

    console.log("✅ MongoDB Connected")
    console.log("DB:", conn.connection.name)
    console.log("Pool Size:", conn.connection.pool.size)

  } catch (error) {
    console.log("❌ Mongo Error:", error.message)
    process.exit(1)
  }
}

module.exports = connectDB