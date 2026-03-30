const express = require("express")
const router = express.Router()

const Booking = require("../models/Booking")
const mongoose = require("mongoose")
const cacheService = require("../services/cacheService")

// ⭐ GET AVAILABLE SLOTS - OPTIMIZED WITH CACHE
router.get("/slots", async (req, res) => {

  try {
    const cacheKey = 'slots:all'

    // ⭐⭐⭐ CACHE: Check cache first (slots rarely change)
    const cached = cacheService.get(cacheKey)
    if (cached) {
      return res.json(cached)
    }

    // ⭐ define working dates (could be made dynamic from DB later)
    const dates = [
      "24 March",
      "25 March",
      "26 March"
    ]

    // ⭐ define daily time slots
    const times = [
      "09:00 AM",
      "01:00 PM",
      "04:00 PM"
    ]

    // ⭐⭐⭐ PERFORMANCE: Query ONLY needed dates, projection reduces data transfer
    const bookings = await Booking.find(
      { date: { $in: dates } },  // Only fetch relevant dates
      { time: 1, date: 1, _id: 0 }  // Projection: only get time and date fields
    ).lean()  // Plain objects, faster

    // ⭐ prepare result
    const slotResult = dates.map(date => {
      // find booked times for this date
      const bookedTimes = bookings
        .filter(b => b.date === date)
        .map(b => b.time)

      return {
        date: date,
        availableTimes: times.filter(t => !bookedTimes.includes(t))
      }
    })

    // ⭐⭐⭐ CACHE: Store result for 5 minutes
    cacheService.set(cacheKey, slotResult, 5 * 60 * 1000)

    res.json(slotResult)

  } catch (err) {
    console.error("❌ Slots fetch error:", err)
    res.status(500).json({ message: "Slot fetch failed" })
  }

})

module.exports = router
