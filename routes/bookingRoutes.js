const express = require("express")
const router = express.Router()

const Booking = require("../models/Booking")
const sendBookingEmail = require("../services/emailService")
const authMiddleware = require("../middleware/authMiddleware")

/* ======================================================
   ⭐ CREATE BOOKING (PUBLIC)
====================================================== */
router.post("/book", async (req, res) => {

  try {

    const {
      name,
      phone,
      email,
      address,
      problem,
      model,
      service,
      date,
      time
    } = req.body

    /* ⭐ VALIDATION */
    if (!name || !phone || !address || !model || !date || !time) {
      return res.status(400).json({
        success: false,
        message: "Required fields missing"
      })
    }

    /* ⭐ SLOT CHECK */
    const slotTaken = await Booking.findOne({ date, time })

    if (slotTaken) {
      return res.status(409).json({
        success: false,
        message: "This slot is already booked"
      })
    }

    /* ⭐ CREATE BOOKING */
    const booking = await Booking.create({
      name,
      phone,
      email,
      address,
      problem,
      model,
      service,
      date,
      time
    })

    /* ⭐ EMAIL (FAIL SAFE) */
    try {
      await sendBookingEmail(booking)
    } catch (mailErr) {
      console.log("⚠ Email sending failed:", mailErr.message)
    }

    return res.status(201).json({
      success: true,
      message: "Booking successful",
      booking
    })

  } catch (error) {

    console.log("❌ Booking Create Error:", error.message)

    return res.status(500).json({
      success: false,
      message: "Server error while booking"
    })
  }

})



/* ======================================================
   ⭐ GET ALL BOOKINGS (ADMIN PROTECTED)
====================================================== */
router.get("/bookings", authMiddleware, async (req, res) => {

  try {

    const bookings = await Booking.find()
      .sort({ createdAt: -1 })

    return res.json({
      success: true,
      count: bookings.length,
      bookings
    })

  } catch (error) {

    console.log("❌ Fetch Bookings Error:", error.message)

    return res.status(500).json({
      success: false,
      message: "Failed to fetch bookings"
    })
  }

})



/* ======================================================
   ⭐ DELETE BOOKING (ADMIN PROTECTED)
====================================================== */
router.delete("/book/:id", authMiddleware, async (req, res) => {

  try {

    const deletedBooking = await Booking.findByIdAndDelete(req.params.id)

    if (!deletedBooking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found"
      })
    }

    return res.json({
      success: true,
      message: "Booking deleted successfully"
    })

  } catch (error) {

    console.log("❌ Delete Booking Error:", error.message)

    return res.status(500).json({
      success: false,
      message: "Delete failed"
    })
  }

})

module.exports = router