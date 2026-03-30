const express = require("express")
const router = express.Router()

const Admin = require("../models/Admin")
const Employee = require("../models/Employee")
const Booking = require("../models/Booking")
const mongoose = require("mongoose")
const cacheService = require("../services/cacheService")

const jwt = require("jsonwebtoken")
const bcrypt = require("bcryptjs")

// ⭐ VERIFY TOKEN
const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "No token provided"
    })
  }

  const token = authHeader.split(" ")[1]

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    req.admin = decoded
    next()
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: "Invalid token"
    })
  }
}

// ───────────────────────── ADMIN LOGIN ─────────────────────────
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and Password required"
      })
    }

    const admin = await Admin.findOne({ email }).select("+password")

    if (!admin) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials"
      })
    }

    let isMatch = false

    if (admin.password && admin.password.startsWith("$2")) {
      isMatch = await bcrypt.compare(password, admin.password)
    } else {
      isMatch = password === admin.password
    }

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials"
      })
    }

    const token = jwt.sign(
      { id: admin._id, email: admin.email, role: "admin" },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    )

    res.json({
      success: true,
      token,
      admin: { id: admin._id, email: admin.email }
    })

  } catch (err) {
    console.log(err)
    res.status(500).json({
      success: false,
      message: "Server error"
    })
  }
})


// ───────────────────────── EMPLOYEES ─────────────────────────

// GET employees - WITH CACHE
router.get("/employees", verifyToken, async (req, res) => {
  try {
    const cacheKey = 'employees:all'

    // Check cache first
    const cached = cacheService.get(cacheKey)
    if (cached) {
      return res.json({ success: true, employees: cached, cached: true })
    }

    const employees = await Employee.find()
      .select('-__v')  // Exclude __v field
      .sort({ createdAt: -1 })
      .lean()

    // Cache for 2 minutes
    cacheService.set(cacheKey, employees, 2 * 60 * 1000)

    res.json({ success: true, employees, cached: false })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// ADD employee
router.post("/employees", verifyToken, async (req, res) => {
  try {
    const { name, role, phone, email, status } = req.body
    const emp = new Employee({ name, role, phone, email, status })
    await emp.save()

    // Invalidate employees cache
    cacheService.del('employees:all')

    res.json({ success: true, employee: emp })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// DELETE employee
router.delete("/employees/:id", verifyToken, async (req, res) => {
  try {
    const employeeId = req.params.id

    if (!mongoose.Types.ObjectId.isValid(employeeId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid employee ID format"
      })
    }

    await Employee.findByIdAndDelete(employeeId)

    // Invalidate employees cache
    cacheService.del('employees:all')

    res.json({ success: true, message: "Employee deleted" })
  } catch (err) {
    console.error("❌ Delete Employee Error:", err)
    res.status(500).json({ success: false, message: err.message })
  }
})


// ───────────────────────── ASSIGN BOOKING ─────────────────────────
router.patch("/bookings/:id/assign", verifyToken, async (req, res) => {
  try {
    const { employeeId } = req.body
    const bookingId = req.params.id

    // Validate IDs format
    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID format"
      })
    }

    if (!employeeId || !mongoose.Types.ObjectId.isValid(employeeId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid employee ID format"
      })
    }

    const emp = await Employee.findById(employeeId)
    if (!emp) {
      return res.status(404).json({
        success: false,
        message: "Employee not found"
      })
    }

    const booking = await Booking.findByIdAndUpdate(
      bookingId,
      {
        status: "assigned",
        assignedTo: emp.name,
        assignedEmployeeId: employeeId
      },
      { new: true, runValidators: true }
    )

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found"
      })
    }

    await Employee.findByIdAndUpdate(
      employeeId,
      { $inc: { assigned: 1 }, activeId: booking._id }
    )

    // Invalidate cached data
    cacheService.invalidateBookings()

    res.json({ success: true, booking })

  } catch (err) {
    console.error("❌ Assign Booking Error:", err)
    console.error("❌ Stack:", err.stack)
    return res.status(500).json({
      success: false,
      message: "Server error while assigning booking"
    })
  }
})


// ───────────────────────── ⭐ COMPLETE BOOKING ─────────────────────────
router.patch("/bookings/:id/complete", verifyToken, async (req, res) => {
  try {
    const { remarks } = req.body
    const bookingId = req.params.id

    // Validate booking ID format
    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID format"
      })
    }

    const booking = await Booking.findById(bookingId)

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found"
      })
    }

    // Update booking fields
    booking.status = "completed"
    booking.completionRemarks = remarks || ""
    booking.completedAt = new Date()

    // Sanitize: Clear invalid assignedEmployeeId to prevent CastError on save
    if (booking.assignedEmployeeId && !mongoose.Types.ObjectId.isValid(booking.assignedEmployeeId)) {
      console.warn("⚠ Invalid assignedEmployeeId found, clearing it:", booking.assignedEmployeeId)
      booking.assignedEmployeeId = null
    }

    try {
      await booking.save()
    } catch (saveErr) {
      console.error("❌ Booking save failed:", saveErr.message)
      console.error("❌ Booking data:", {
        _id: booking._id,
        assignedEmployeeId: booking.assignedEmployeeId,
        status: booking.status
      })
      throw saveErr  // Re-throw to be caught by outer catch
    }

    // reduce employee load
    if (booking.assignedEmployeeId) {
      try {
        // Validate ObjectId before querying
        if (mongoose.Types.ObjectId.isValid(booking.assignedEmployeeId)) {
          await Employee.findByIdAndUpdate(
            booking.assignedEmployeeId,
            {
              $inc: {
                completed: 1,   // ⭐ increase completed
                assigned: -1    // ⭐ decrease assigned
              },
              $set: {
                activeId: null
              }
            }
          )
        } else {
          console.warn("⚠ Invalid assignedEmployeeId format:", booking.assignedEmployeeId)
        }
      } catch (empErr) {
        // Log employee update error but don't fail booking completion
        console.error("⚠ Failed to update employee workload:", empErr.message)
      }
    }

    // Invalidate cached data
    cacheService.invalidateBookings()

    res.json({
      success: true,
      message: "Booking completed",
      booking
    })

  } catch (err) {
    console.error("❌ Complete Booking Error:", err)
    console.error("❌ Stack:", err.stack)
    return res.status(500).json({
      success: false,
      message: "Server error while completing booking"
    })
  }
})


// ───────────────────────── DEBUG: CACHE STATS ─────────────────────────
router.get("/cache-stats", verifyToken, (req, res) => {
  const stats = require("../services/cacheService").stats()
  res.json({
    success: true,
    message: "Cache statistics",
    stats
  })
})


module.exports = router