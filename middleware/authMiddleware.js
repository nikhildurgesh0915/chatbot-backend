const jwt = require("jsonwebtoken")
const Admin = require("../models/Admin")

const authMiddleware = async (req, res, next) => {
  try {

    /* ⭐ SECRET CHECK */
    if (!process.env.JWT_SECRET) {
      console.log("❌ JWT_SECRET missing in .env")
      return res.status(500).json({
        success: false,
        message: "Server configuration error"
      })
    }

    /* ⭐ HEADER CHECK */
    const authHeader = req.headers.authorization

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authorization denied. Token missing"
      })
    }

    /* ⭐ TOKEN EXTRACT */
    const token = authHeader.split(" ")[1]

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Invalid authorization format"
      })
    }

    /* ⭐ VERIFY TOKEN */
    const decoded = jwt.verify(token, process.env.JWT_SECRET)

    /* ⭐ ADMIN EXISTENCE CHECK (ULTRA IMPORTANT) */
    const admin = await Admin.findById(decoded.id).select("-password")

    if (!admin) {
      return res.status(401).json({
        success: false,
        message: "Admin no longer exists"
      })
    }

    /* ⭐ ATTACH CLEAN ADMIN */
    req.admin = admin

    next()

  } catch (error) {

    console.log("🔐 Auth Error:", error.message)

    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Session expired. Please login again"
      })
    }

    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({
        success: false,
        message: "Invalid token"
      })
    }

    return res.status(500).json({
      success: false,
      message: "Authentication failed"
    })
  }
}

module.exports = authMiddleware