const dotenv  = require("dotenv");
const mongoose = require("mongoose");
dotenv.config({ path: "../.env" });

const User    = require("../models/User");
const Listing = require("../models/Listing");

const seed = async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log("Connected for seeding...");

  await User.deleteMany({});
  await Listing.deleteMany({});

  const host = await User.create({
    name: "Aditya Host", email: "host@test.com", password: "password123", role: "host",
  });

  await Listing.insertMany([
    {
      host: host._id, type: "stay", title: "Cozy Beach Cottage", pricePerNight: 2500,
      location: { city: "Goa", state: "Goa", country: "India" },
      category: ["beach", "cottage"], rating: 4.5, reviewCount: 8, isTopPick: true, maxGuests: 4,
      amenities: ["WiFi", "AC", "Kitchen"],
    },
    {
      host: host._id, type: "vehicle", title: "Toyota Innova Crysta", pricePerNight: 3000,
      category: ["SUV", "family"],
      vehicle: { make: "Toyota", model: "Innova Crysta", year: 2022, transmission: "automatic", fuelType: "diesel" },
      rating: 4.2, reviewCount: 5, isTopPick: true, maxGuests: 7,
    },
    {
      host: host._id, type: "stay", title: "Mountain View Cabin", pricePerNight: 1800,
      location: { city: "Manali", state: "Himachal Pradesh", country: "India" },
      category: ["mountain", "cabin"], rating: 3.8, reviewCount: 2, maxGuests: 2,
    },
  ]);

  console.log("✅ Seed complete");
  process.exit(0);
};

seed().catch((err) => { console.error(err); process.exit(1); });
