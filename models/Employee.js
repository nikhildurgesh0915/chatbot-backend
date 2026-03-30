const mongoose = require("mongoose")

const employeeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    role: {
      type: String,
      enum: ["Technician", "Supervisor", "Manager"],
      default: "Technician"
    },

    phone: {
      type: String,
      default: ""
    },

    email: {
      type: String,
      default: ""
    },

    status: {
      type: String,
      enum: ["Active", "On Leave"],
      default: "Active"
    },

    // ⭐ CURRENT ACTIVE ASSIGNMENTS
    assigned: {
      type: Number,
      default: 0
    },

    // ⭐ TOTAL COMPLETED JOBS
    completed: {
      type: Number,
      default: 0
    },

    // ⭐ CURRENT WORKING BOOKING ID
    activeId: {
      type: String,
      default: null
    }
  },
  {
    timestamps: true
  }
)

// ⭐⭐⭐ PERFORMANCE INDEXES ⭐⭐⭐
employeeSchema.index({ createdAt: -1 })           // For sorting employees
employeeSchema.index({ status: 1 })              // For filtering by status
employeeSchema.index({ role: 1 })                // For filtering by role
employeeSchema.index({ activeId: 1 })            // For finding employees with active bookings

module.exports = mongoose.model("Employee", employeeSchema)