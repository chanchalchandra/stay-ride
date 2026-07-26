const router = require("express").Router();
const Booking = require("../models/Booking");
const Listing = require("../models/Listing");
const User    = require("../models/User");
const { verifyToken } = require("../middleware/auth");

// POST /api/bookings — create a booking
router.post("/", verifyToken, async (req, res) => {
  try {
    const { listingId, fromDate, toDate, guests } = req.body;

    const listing = await Listing.findById(listingId);
    if (!listing) return res.status(404).json({ message: "Listing not found" });

    // Check availability
    const conflict = listing.bookedDates.some(
      (d) => new Date(fromDate) < new Date(d.to) && new Date(toDate) > new Date(d.from)
    );
    if (conflict) return res.status(400).json({ message: "Dates not available" });

    const nights = Math.ceil((new Date(toDate) - new Date(fromDate)) / (1000 * 60 * 60 * 24));
    const totalPrice = nights * listing.pricePerNight;

    const booking = await Booking.create({
      user: req.user._id,
      listing: listingId,
      fromDate, toDate, nights, totalPrice, guests,
    });

    res.status(201).json(booking);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// GET /api/bookings/my — user's own bookings
router.get("/my", verifyToken, async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .populate("listing", "title images type location pricePerNight")
      .sort({ createdAt: -1 });
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/bookings/:id/cancel
router.patch("/:id/cancel", verifyToken, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: "Not found" });
    if (String(booking.user) !== String(req.user._id))
      return res.status(403).json({ message: "Not your booking" });
    if (booking.status === "confirmed")
      return res.status(400).json({ message: "Cannot cancel a confirmed booking — contact support" });

    booking.status = "cancelled";
    await booking.save();
    res.json({ message: "Booking cancelled" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
