# STAY&RIDE

Full-stack marketplace for short-term stays & vehicle rentals.

**Stack:** Next.js 14 · Node.js · Express · MongoDB · JWT · Stripe · Razorpay

---

## Quick Start

### 1. Clone & install

```bash
git clone https://github.com/yourname/stayandride.git
cd stayandride

# Backend
cd server && npm install

# Frontend
cd ../client && npm install
```

### 2. Configure environment variables

```bash
# Server
cp server/.env.example server/.env
# Fill in MONGODB_URI, JWT_SECRET, STRIPE keys, RAZORPAY keys, CLOUDINARY

# Client
cp client/.env.local.example client/.env.local
# Fill in NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY, NEXT_PUBLIC_RAZORPAY_KEY_ID
```

### 3. Run dev servers (two terminals)

```bash
# Terminal 1 — Backend
cd server && npm run dev        # http://localhost:5000

# Terminal 2 — Frontend
cd client && npm run dev        # http://localhost:3000
```

### 4. Seed the database (optional)

```bash
cd server && npm run seed
```

---

## API Routes

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| POST | /api/auth/register | — | Register user |
| POST | /api/auth/login | — | Login |
| GET | /api/auth/me | ✓ | Get current user |
| GET | /api/listings | — | Search listings |
| POST | /api/listings | ✓ | Create listing |
| GET | /api/listings/:id | — | Listing detail |
| POST | /api/bookings | ✓ | Create booking |
| GET | /api/bookings/my | ✓ | My bookings |
| POST | /api/payments/stripe/create-intent | ✓ | Stripe payment |
| POST | /api/payments/razorpay/create-order | ✓ | Razorpay order |
| GET | /api/users/recommendations | ✓ | AI recommendations |

---

## Build Order

1. ✅ Auth (JWT register/login)
2. ✅ Listings CRUD + availability
3. ✅ Bookings + date conflict check
4. ✅ Payments (Stripe + Razorpay/UPI)
5. ✅ AI recommendation engine
6. ✅ Gamified badges on User model
7. ⬜ Next.js pages & UI components
8. ⬜ Deploy server → Railway, client → Vercel
