const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
  {
    user:    { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    listing: { type: mongoose.Schema.Types.ObjectId, ref: "Listing", required: true },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: "Booking" },
    rating:  { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, trim: true },
  },
  { timestamps: true }
);

// One review per user per listing
reviewSchema.index({ user: 1, listing: 1 }, { unique: true });

// After saving a review, recalculate the listing's average rating
reviewSchema.post("save", async function () {
  const Listing = require("./Listing");
  const Review = mongoose.model("Review");

  const stats = await Review.aggregate([
    { $match: { listing: this.listing } },
    { $group: { _id: "$listing", avgRating: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);

  if (stats.length > 0) {
    const listing = await Listing.findById(this.listing);
    listing.rating      = Math.round(stats[0].avgRating * 10) / 10;
    listing.reviewCount = stats[0].count;
    listing.updateTopPick();
    await listing.save();
  }
});

module.exports = mongoose.model("Review", reviewSchema);
