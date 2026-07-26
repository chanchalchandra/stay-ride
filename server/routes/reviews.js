const router = require("express").Router();
const Review  = require("../models/Review");
const Booking = require("../models/Booking");
const { verifyToken } = require("../middleware/auth");

// POST /api/reviews — submit a review (must have a completed booking)
router.post("/", verifyToken, async (req, res) => {
  try {
    const { listingId, bookingId, rating, comment } = req.body;

    const booking = await Booking.findOne({
      _id: bookingId, user: req.user._id, listing: listingId, status: "completed",
    });
    if (!booking)
      return res.status(403).json({ message: "You can only review listings you have stayed at" });

    const review = await Review.create({
      user: req.user._id, listing: listingId, booking: bookingId, rating, comment,
    });

    res.status(201).json(review);
  } catch (err) {
    if (err.code === 11000)
      return res.status(400).json({ message: "You have already reviewed this listing" });
    res.status(400).json({ message: err.message });
  }
});

// GET /api/reviews/:listingId — all reviews for a listing
router.get("/:listingId", async (req, res) => {
  try {
    const reviews = await Review.find({ listing: req.params.listingId })
      .populate("user", "name avatar")
      .sort({ createdAt: -1 });
    res.json(reviews);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
