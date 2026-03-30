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

module.exports = mongoose.model("Employee", employeeSchema)