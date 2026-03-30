const express = require("express")
const router = express.Router()

const Booking = require("../models/Booking")
const mongoose = require("mongoose")
const sendBookingEmail = require("../services/emailService")
const authMiddleware = require("../middleware/authMiddleware")
const cacheService = require("../services/cacheService")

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

    /* ⭐ EMAIL (NON-BLOCKING - FIRE AND FORGET) */
    // Send emails in background without blocking response
    sendBookingEmail(booking).catch(mailErr => {
      console.error("⚠ Email sending failed:", mailErr.message)
    })

    // Invalidate cached bookings and slots
    cacheService.invalidateBookings()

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
   ⭐ GET ALL BOOKINGS WITH CACHE & PAGINATION (ADMIN PROTECTED)
====================================================== */
router.get("/bookings", authMiddleware, async (req, res) => {

  try {
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 20
    const skip = (page - 1) * limit
    const refresh = req.query.refresh === 'true'

    // Validate limit (max 100)
    if (limit > 100) {
      return res.status(400).json({
        success: false,
        message: "Limit cannot exceed 100"
      })
    }

    const cacheKey = `bookings:page:${page}:limit:${limit}`

    // ⭐⭐⭐ CACHE: Skip cache if refresh=true or cache miss
    if (!refresh) {
      const cached = cacheService.get(cacheKey)
      if (cached) {
        return res.json({
          ...cached,
          cached: true
        })
      }
    }

    // ⭐⭐⭐ PERFORMANCE: Use lean() + projection to fetch only needed fields
    const bookings = await Booking.find()
      .select('-__v')  // Exclude __v field
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean()  // Returns plain JS objects (2-3x faster)

    // Get total count (cached separately)
    const totalCacheKey = 'bookings:total'
    let total = cacheService.get(totalCacheKey)
    if (!total) {
      total = await Booking.estimatedDocumentCount()
      cacheService.set(totalCacheKey, total, 60 * 1000) // Cache 1 minute
    }

    const response = {
      success: true,
      count: bookings.length,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      hasMore: page * limit < total,
      bookings
    }

    // ⭐⭐⭐ CACHE: Store response for 30 seconds
    cacheService.set(cacheKey, response, 30 * 1000)

    res.json(response)

  } catch (error) {
    console.error("❌ Fetch Bookings Error:", error)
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
    const bookingId = req.params.id

    // Validate booking ID format
    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID format"
      })
    }

    const deletedBooking = await Booking.findByIdAndDelete(bookingId)

    if (!deletedBooking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found"
      })
    }

    // Invalidate cached bookings and slots
    cacheService.invalidateBookings()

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