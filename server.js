const express = require("express")
const cors = require("cors")
const compression = require("compression")  // ⭐ Response compression
require("dotenv").config()

const connectDB = require("./config/db")

// ⭐ connect DB
connectDB()

const app = express()

// ⭐⭐⭐ GLOBAL MIDDLEWARES (VERY IMPORTANT → must be BEFORE routes)
app.use(compression())  // ⭐ Compress responses (smaller payloads)
app.use(cors())
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// ⭐ test route
app.get("/", (req, res) => {
  res.send("API WORKING 🚀")
})

/* ⭐ ROUTES */
app.use("/api/admin", require("./routes/adminRoutes"))
app.use("/api", require("./routes/bookingRoutes"))
app.use("/api", require("./routes/slotRoutes"))

/* ⭐ SERVER START */
const PORT = process.env.PORT || 8000
app.listen(PORT, () => {
  console.log(`✅ Server running on ${PORT}`)
})