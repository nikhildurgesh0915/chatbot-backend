const nodemailer = require("nodemailer")

const sendBookingEmail = async (booking) => {

    const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
            user: process.env.EMAIL,
            pass: process.env.PASSWORD
        }
    })

    // ⭐ CUSTOMER MAIL
    await transporter.sendMail({
        from: process.env.EMAIL,
        to: booking.email,
        subject: "TV Repair Booking Confirmed ✅",
        html: `
            <h2>Booking Confirmed</h2>
            <p>Hello ${booking.name},</p>

            <p>Your TV repair appointment is scheduled.</p>

            <b>Date:</b> ${booking.date} <br/>
            <b>Time:</b> ${booking.time} <br/>
            <b>Service:</b> ${booking.service} <br/>
            <b>Address:</b> ${booking.address} <br/>

            <p>Our technician will visit you.</p>

            <br/>
            <p>TV Repair Team 🇩🇪</p>
        `
    })


    // ⭐ ADMIN MAIL
    await transporter.sendMail({
        from: process.env.EMAIL,
        to: process.env.ADMIN_EMAIL,
        subject: "New Booking Received 🚀",
        html: `
            <h3>New Repair Booking</h3>

            Name: ${booking.name} <br/>
            Phone: ${booking.phone} <br/>
            Model: ${booking.model} <br/>
            Problem: ${booking.problem} <br/>
            Date: ${booking.date} <br/>
            Time: ${booking.time} <br/>
            Address: ${booking.address}
        `
    })

}

module.exports = sendBookingEmail