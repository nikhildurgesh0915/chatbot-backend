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
})

module.exports = mongoose.model("Booking", bookingSchema)