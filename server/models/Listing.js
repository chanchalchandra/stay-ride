const mongoose = require("mongoose");

const listingSchema = new mongoose.Schema(
  {
    host:    { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type:    { type: String, enum: ["stay", "vehicle"], required: true },
    title:   { type: String, required: true, trim: true },
    description: { type: String },
    images:  [String],  // Cloudinary URLs

    // Location (for stays)
    location: {
      address: String,
      city:    String,
      state:   String,
      country: String,
      coordinates: { lat: Number, lng: Number },
    },

    // Vehicle-specific fields
    vehicle: {
      make:        String,   // e.g. "Toyota"
      model:       String,   // e.g. "Innova"
      year:        Number,
      transmission: { type: String, enum: ["manual", "automatic"] },
      fuelType:    String,
    },

    pricePerNight: { type: Number, required: true },  // or per day for vehicles
    maxGuests:     { type: Number, default: 1 },
    amenities:     [String],
    category:      [String],   // e.g. ["beach", "SUV", "mountain"]

    // Availability: array of booked date ranges
    bookedDates: [{ from: Date, to: Date }],

    // Aggregated review stats
    rating:       { type: Number, default: 0 },
    reviewCount:  { type: Number, default: 0 },
    isTopPick:    { type: Boolean, default: false },  // rating >= 4 + reviewCount >= 3

    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Auto-update isTopPick when rating changes
listingSchema.methods.updateTopPick = function () {
  this.isTopPick = this.rating >= 4 && this.reviewCount >= 3;
};

// Text search index
listingSchema.index({ title: "text", description: "text", "location.city": "text" });

module.exports = mongoose.model("Listing", listingSchema);
