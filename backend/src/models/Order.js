import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    title: { type: String, required: true },
    slug: { type: String, required: true },
    coverImage: { type: String, required: true },
    price: { type: Number, required: true },
    discountPrice: { type: Number, default: null },
    effectivePrice: { type: Number, required: true },
    quantity: { type: Number, default: 1, min: 1 },
    comboItems: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
        title: String,
        slug: String,
        coverImage: String,
      },
    ],
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      unique: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    customerName: {
      type: String,
      required: [true, 'Customer name is required'],
      trim: true,
    },
    customerEmail: {
      type: String,
      required: [true, 'Customer email is required'],
      lowercase: true,
      trim: true,
      index: true,
    },
    customerPhone: {
      type: String,
      trim: true,
      default: '',
    },
    billingCity: { type: String, trim: true, default: '' },
    billingState: { type: String, trim: true, default: '' },
    products: [orderItemSchema],
    subtotal: {
      type: Number,
      required: true,
    },
    discountAmount: {
      type: Number,
      default: 0,
    },
    couponCode: {
      type: String,
      default: null,
    },
    totalAmount: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    razorpayOrderId: {
      type: String,
      index: true,
    },
    razorpayPaymentId: {
      type: String,
      default: null,
    },
    razorpaySignature: {
      type: String,
      default: null,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'pending',
      index: true,
    },
    orderStatus: {
      type: String,
      enum: ['created', 'completed', 'cancelled', 'refunded'],
      default: 'created',
    },
    refundId: { type: String, default: null },
    refundedAt: { type: Date, default: null },
    paidAt: { type: Date, default: null },
    emailSent: { type: Boolean, default: false },
  },
  { timestamps: true }
);

orderSchema.pre('save', function () {
  if (!this.orderNumber) {
    const rand = Math.floor(1000 + Math.random() * 9000);
    const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
    this.orderNumber = `CN-${datePart}-${rand}`;
  }
});

const Order = mongoose.model('Order', orderSchema);
export default Order;
