const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
  {
    user:    { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    listing: { type: mongoose.Schema.Types.ObjectId, ref: "Listing", required: true },

    fromDate: { type: Date, required: true },
    toDate:   { type: Date, required: true },
    nights:   { type: Number, required: true },

    totalPrice: { type: Number, required: true },

    status: {
      type: String,
      enum: ["pending", "confirmed", "cancelled", "completed"],
      default: "pending",
    },

    payment: {
      method:    { type: String, enum: ["stripe", "razorpay"] },
      paymentId: String,   // Stripe/Razorpay payment ID
      orderId:   String,   // Razorpay order ID
      status:    { type: String, enum: ["pending", "paid", "failed"], default: "pending" },
      paidAt:    Date,
    },

    guests: { type: Number, default: 1 },
  },
  { timestamps: true }
);

// After a booking is confirmed, mark dates as booked on the listing
bookingSchema.post("save", async function () {
  if (this.status === "confirmed") {
    const Listing = require("./Listing");
    await Listing.findByIdAndUpdate(this.listing, {
      $push: { bookedDates: { from: this.fromDate, to: this.toDate } },
    });
  }
});

module.exports = mongoose.model("Booking", bookingSchema);
