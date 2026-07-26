const router = require("express").Router();
const Listing = require("../models/Listing");
const { verifyToken, requireRole } = require("../middleware/auth");

// GET /api/listings — search + filter
router.get("/", async (req, res) => {
  try {
    const { type, city, minPrice, maxPrice, from, to, topPick, search, page = 1, limit = 12 } = req.query;

    const filter = { isActive: true };
    if (type)     filter.type = type;
    if (city)     filter["location.city"] = new RegExp(city, "i");
    if (topPick)  filter.isTopPick = true;
    if (minPrice || maxPrice) {
      filter.pricePerNight = {};
      if (minPrice) filter.pricePerNight.$gte = Number(minPrice);
      if (maxPrice) filter.pricePerNight.$lte = Number(maxPrice);
    }
    if (search) filter.$text = { $search: search };

    // Availability filter: exclude listings with overlapping booked dates
    if (from && to) {
      filter.bookedDates = {
        $not: {
          $elemMatch: { from: { $lt: new Date(to) }, to: { $gt: new Date(from) } },
        },
      };
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [listings, total] = await Promise.all([
      Listing.find(filter).populate("host", "name avatar rating").skip(skip).limit(Number(limit)).sort({ isTopPick: -1, rating: -1 }),
      Listing.countDocuments(filter),
    ]);

    res.json({ listings, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/listings/:id
router.get("/:id", async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id).populate("host", "name avatar rating badges");
    if (!listing) return res.status(404).json({ message: "Listing not found" });
    res.json(listing);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/listings — create (host only)
router.post("/", verifyToken, async (req, res) => {
  try {
    const listing = await Listing.create({ ...req.body, host: req.user._id });
    res.status(201).json(listing);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT /api/listings/:id — update (owner only)
router.put("/:id", verifyToken, async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) return res.status(404).json({ message: "Not found" });
    if (String(listing.host) !== String(req.user._id))
      return res.status(403).json({ message: "Not your listing" });

    Object.assign(listing, req.body);
    await listing.save();
    res.json(listing);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE /api/listings/:id
router.delete("/:id", verifyToken, async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) return res.status(404).json({ message: "Not found" });
    if (String(listing.host) !== String(req.user._id))
      return res.status(403).json({ message: "Not your listing" });

    listing.isActive = false;
    await listing.save();
    res.json({ message: "Listing removed" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
