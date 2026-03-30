const mongoose = require("mongoose")

const bookingSchema = new mongoose.Schema({
  name: String,
  phone: String,
  email: String,
  address: String,
  service: String,
  model: String,
  date: String,
  time: String,
  problem: String,

  status: {
    type: String,
    default: "scheduled"   // scheduled | assigned | completed | cancelled
  },

  assignedTo: {
    type: String,
    default: ""
  },

  assignedEmployeeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Employee",
    default: null
  },

  completionRemarks: {      // ⭐ ADD THIS
    type: String,
    default: ""
  },

  completedAt: {            // ⭐ optional but BEST practice
    type: Date,
    default: null
  },

  createdAt: {
    type: Date,
    default: Date.now
  },
}, {
  // Enable automatic index creation
  timestamps: true
})

// ⭐⭐⭐ PERFORMANCE INDEXES ⭐⭐⭐
bookingSchema.index({ createdAt: -1 })           // For sorting bookings
bookingSchema.index({ date: 1, time: 1 }, { unique: true })  // For slot checks, prevent duplicates
bookingSchema.index({ status: 1 })              // For filtering by status
bookingSchema.index({ assignedEmployeeId: 1 })  // For employee-based queries
bookingSchema.index({ date: 1 })                // For date-based queries (slots)

module.exports = mongoose.model("Booking", bookingSchema)