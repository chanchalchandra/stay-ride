const router  = require("express").Router();
const Booking = require("../models/Booking");
const { verifyToken } = require("../middleware/auth");

// â”€â”€â”€ STRIPE â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);

// POST /api/payments/stripe/create-intent
router.post("/stripe/create-intent", verifyToken, async (req, res) => {
  try {
    const { bookingId } = req.body;
    const booking = await Booking.findById(bookingId).populate("listing", "title");
    if (!booking) return res.status(404).json({ message: "Booking not found" });

    const intent = await stripe.paymentIntents.create({
      amount:   Math.round(booking.totalPrice * 100),  // paise/cents
      currency: "inr",
      metadata: { bookingId: bookingId.toString() },
    });

    res.json({ clientSecret: intent.client_secret });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/payments/stripe/webhook â€” Stripe webhook to confirm booking
router.post("/stripe/webhook", require("express").raw({ type: "application/json" }), async (req, res) => {
  const sig   = req.headers["stripe-signature"];
  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    return res.status(400).json({ message: `Webhook error: ${err.message}` });
  }

  if (event.type === "payment_intent.succeeded") {
    const { bookingId } = event.data.object.metadata;
    await Booking.findByIdAndUpdate(bookingId, {
      status:          "confirmed",
      "payment.status": "paid",
      "payment.paymentId": event.data.object.id,
      "payment.method": "stripe",
      "payment.paidAt": new Date(),
    });
  }

  res.json({ received: true });
});

// â”€â”€â”€ RAZORPAY (UPI) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const Razorpay = require("razorpay");
const crypto   = require("crypto");

const getRazorpay = () => new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID || "placeholder", key_secret: process.env.RAZORPAY_KEY_SECRET || "placeholder" });

// POST /api/payments/razorpay/create-order
router.post("/razorpay/create-order", verifyToken, async (req, res) => {
  try {
    const { bookingId } = req.body;
    const booking = await Booking.findById(bookingId);
    if (!booking) return res.status(404).json({ message: "Booking not found" });

    const order = await getRazorpay().orders.create({
      amount:   Math.round(booking.totalPrice * 100),
      currency: "INR",
      receipt:  bookingId.toString(),
    });

    await Booking.findByIdAndUpdate(bookingId, { "payment.orderId": order.id, "payment.method": "razorpay" });

    res.json({ orderId: order.id, amount: order.amount, currency: order.currency });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/payments/razorpay/verify â€” verify Razorpay signature after payment
router.post("/razorpay/verify", verifyToken, async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, bookingId } = req.body;

    const hmac = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (hmac !== razorpay_signature)
      return res.status(400).json({ message: "Invalid payment signature" });

    await Booking.findByIdAndUpdate(bookingId, {
      status:              "confirmed",
      "payment.status":    "paid",
      "payment.paymentId": razorpay_payment_id,
      "payment.paidAt":    new Date(),
    });

    res.json({ message: "Payment verified and booking confirmed" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;


