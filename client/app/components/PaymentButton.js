'use client'
import { useState } from 'react'
import api from '../lib/api'
import styles from './PaymentButton.module.css'

export default function PaymentButton({ booking, onSuccess }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const loadRazorpay = () =>
    new Promise(resolve => {
      if (window.Razorpay) return resolve(true)
      const script = document.createElement('script')
      script.src = 'https://checkout.razorpay.com/v1/checkout.js'
      script.onload = () => resolve(true)
      script.onerror = () => resolve(false)
      document.body.appendChild(script)
    })

  const handlePayment = async () => {
    setError('')
    setLoading(true)

    const loaded = await loadRazorpay()
    if (!loaded) {
      setError('Failed to load payment gateway. Check your internet.')
      setLoading(false)
      return
    }

    try {
      // 1. Create Razorpay order on backend
      const { data } = await api.post('/payments/razorpay/create-order', {
        bookingId: booking._id,
      })

      // 2. Open Razorpay checkout
      const options = {
        key:         process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount:      data.amount,
        currency:    data.currency,
        name:        'STAY&RIDE',
        description: booking.listing?.title || 'Booking Payment',
        order_id:    data.orderId,
        prefill: {
          name:    booking.userName  || '',
          email:   booking.userEmail || '',
          contact: booking.userPhone || '',
        },
        theme: { color: '#6c63ff' },
        modal: {
          ondismiss: () => setLoading(false),
        },
        handler: async (response) => {
          try {
            // 3. Verify payment on backend
            await api.post('/payments/razorpay/verify', {
              razorpay_order_id:   response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature:  response.razorpay_signature,
              bookingId:           booking._id,
            })
            setLoading(false)
            onSuccess?.()
          } catch (err) {
            setError('Payment verification failed. Contact support.')
            setLoading(false)
          }
        },
      }

      const rzp = new window.Razorpay(options)
      rzp.on('payment.failed', (resp) => {
        setError(`Payment failed: ${resp.error.description}`)
        setLoading(false)
      })
      rzp.open()

    } catch (err) {
      setError(err.response?.data?.message || 'Could not initiate payment')
      setLoading(false)
    }
  }

  return (
    <div className={styles.wrap}>
      {error && <div className={styles.error}>{error}</div>}
      <button
        className={styles.payBtn}
        onClick={handlePayment}
        disabled={loading}
      >
        {loading
          ? <><span className={styles.spinner} /> Processing...</>
          : <>Pay ₹{booking.totalPrice?.toLocaleString()} · UPI / Card / NetBanking</>
        }
      </button>
      <div className={styles.secureNote}>
        <span>🔒</span> Secured by Razorpay · 100% safe
      </div>
    </div>
  )
}
