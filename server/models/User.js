const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    name:     { type: String, required: true, trim: true },
    email:    { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true, minlength: 6 },
    phone:    { type: String },
    avatar:   { type: String, default: "" },
    role:     { type: String, enum: ["user", "host", "admin"], default: "user" },

    // Gamification
    badges:  [{ name: String, awardedAt: { type: Date, default: Date.now } }],
    rating:  { type: Number, default: 0 },
    totalBookings: { type: Number, default: 0 },

    // Preferences (used by AI recommendation engine)
    preferences: {
      categories: [String],   // e.g. ["beach", "mountain", "SUV"]
      priceRange: { min: Number, max: Number },
    },
  },
  { timestamps: true }
);

// Hash password before save
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Compare password
userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

// Auto-award badges based on totalBookings
userSchema.methods.checkBadges = function () {
  const milestones = [
    { count: 1,  name: "First Journey" },
    { count: 5,  name: "Explorer" },
    { count: 10, name: "Road Warrior" },
    { count: 25, name: "Elite Traveller" },
  ];
  milestones.forEach(({ count, name }) => {
    if (
      this.totalBookings >= count &&
      !this.badges.find((b) => b.name === name)
    ) {
      this.badges.push({ name });
    }
  });
};

module.exports = mongoose.model("User", userSchema);
