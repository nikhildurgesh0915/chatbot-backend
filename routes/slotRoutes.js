const express = require("express")
const router = express.Router()
const Booking = require("../models/Booking")

// ⭐ GET AVAILABLE SLOTS
router.get("/slots", async (req, res) => {

  try {

    // ⭐ define working dates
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

    // ⭐ fetch all bookings
    const bookings = await Booking.find()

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

    res.json(slotResult)

  } catch (err) {

    console.log(err)
    res.status(500).json({ message: "Slot fetch failed" })

  }

})

module.exports = router