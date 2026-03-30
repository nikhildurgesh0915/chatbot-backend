const express = require("express")
const router = express.Router()

const Admin = require("../models/Admin")
const Employee = require("../models/Employee")
const Booking = require("../models/Booking")
const mongoose = require("mongoose")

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

// GET employees
router.get("/employees", verifyToken, async (req, res) => {
  try {
    const employees = await Employee.find().sort({ createdAt: -1 })
    res.json({ success: true, employees })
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
    res.json({ success: true, employee: emp })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// DELETE employee
router.delete("/employees/:id", verifyToken, async (req, res) => {
  try {
    await Employee.findByIdAndDelete(req.params.id)
    res.json({ success: true, message: "Employee deleted" })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})


// ───────────────────────── ASSIGN BOOKING ─────────────────────────
router.patch("/bookings/:id/assign", verifyToken, async (req, res) => {
  try {
    const { employeeId } = req.body

    const emp = await Employee.findById(employeeId)
    if (!emp) {
      return res.status(404).json({
        success: false,
        message: "Employee not found"
      })
    }

    const booking = await Booking.findByIdAndUpdate(
      req.params.id,
      {
        status: "assigned",
        assignedTo: emp.name,
        assignedEmployeeId: employeeId
      },
      { new: true }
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

    res.json({ success: true, booking })

  } catch (err) {
    console.log(err)
    res.status(500).json({
      success: false,
      message: "Server error"
    })
  }
})


// ───────────────────────── ⭐ COMPLETE BOOKING ─────────────────────────
router.patch("/bookings/:id/complete", verifyToken, async (req, res) => {
  try {
    const { remarks } = req.body

    const booking = await Booking.findById(req.params.id)

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found"
      })
    }

    booking.status = "completed"
    booking.completionRemarks = remarks
    booking.completedAt = new Date()

    await booking.save()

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


module.exports = router