const router  = require("express").Router();
const User    = require("../models/User");
const Booking = require("../models/Booking");
const Listing = require("../models/Listing");
const { verifyToken } = require("../middleware/auth");

// GET /api/users/profile
router.get("/profile", verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("-password");
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/users/profile
router.put("/profile", verifyToken, async (req, res) => {
  try {
    const allowed = ["name", "phone", "avatar", "preferences"];
    const updates = {};
    allowed.forEach((k) => { if (req.body[k] !== undefined) updates[k] = req.body[k]; });

    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true }).select("-password");
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/users/recommendations — AI recommendation engine
// Logic: pull user's booking history → extract categories → find similar listings
// not yet booked by the user → rank by rating and category match score
router.get("/recommendations", verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    // 1. Get all listing IDs the user has booked
    const userBookings = await Booking.find({ user: req.user._id }).select("listing");
    const bookedIds = userBookings.map((b) => b.listing);

    // 2. Find those listings to extract categories (booking history signal)
    const bookedListings = await Listing.find({ _id: { $in: bookedIds } }).select("category type");
    const historyCats = bookedListings.flatMap((l) => l.category);
    const historyTypes = [...new Set(bookedListings.map((l) => l.type))];

    // 3. Combine with user preference categories
    const prefCats = user.preferences?.categories || [];
    const allCats  = [...new Set([...historyCats, ...prefCats])];

    // 4. Find unbooked listings matching categories or type
    const candidates = await Listing.find({
      _id:      { $nin: bookedIds },
      isActive: true,
      $or: [
        { category: { $in: allCats } },
        { type:     { $in: historyTypes } },
      ],
    })
      .populate("host", "name avatar")
      .limit(20);

    // 5. Score: base = rating, bonus for each matching category
    const scored = candidates.map((l) => {
      const matchCount = l.category.filter((c) => allCats.includes(c)).length;
      return { listing: l, score: l.rating + matchCount * 0.5 };
    });

    scored.sort((a, b) => b.score - a.score);

    // 6. Fallback: if no history, return top picks
    const result = scored.length
      ? scored.slice(0, 10).map((s) => s.listing)
      : await Listing.find({ isActive: true, isTopPick: true }).populate("host", "name avatar").limit(10);

    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
