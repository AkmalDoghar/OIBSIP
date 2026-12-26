const mongoose = require('mongoose');
const { Schema } = mongoose;

const itemSnapshot = {
  inventory: { type: Schema.Types.ObjectId, ref: 'Inventory', required: true },
  name: { type: String, required: true },
  price: { type: Number, required: true },
};

const pizzaLineSchema = new Schema(
  {
    name: { type: String, default: 'Custom Artisan Pizza' },
    quantity: { type: Number, required: true, min: 1, default: 1 },
    unitPrice: { type: Number, required: true },
    base: itemSnapshot,
    sauce: itemSnapshot,
    cheese: itemSnapshot,
    vegetables: [itemSnapshot],
  },
  { _id: false }
);

const orderSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    items: {
      base: itemSnapshot,
      sauce: itemSnapshot,
      cheese: itemSnapshot,
      vegetables: [itemSnapshot],
    },
    cartItems: [pizzaLineSchema],
    deliveryAddress: {
      street: { type: String, trim: true, default: '' },
      city: { type: String, trim: true, default: '' },
      phone: { type: String, trim: true, default: '' },
      notes: { type: String, trim: true, default: '' },
    },
    subtotalPrice: { type: Number, default: 0 },
    couponCode: { type: String, default: '' },
    discountAmount: { type: Number, default: 0 },
    totalPrice: { type: Number, required: true },
    status: {
      type: String,
      enum: ['Order Received', 'In Kitchen', 'Sent to Delivery'],
      default: 'Order Received',
    },
    deliveryDriver: { type: String, trim: true, default: 'Unassigned' },
    estimatedMinutes: { type: Number, default: 30 },
    paymentStatus: { type: String, enum: ['Pending', 'Paid', 'Failed'], default: 'Pending' },
    paymentMethod: { type: String, enum: ['razorpay', 'sandbox'], default: 'razorpay' },
    razorpayOrderId: String,
    razorpayPaymentId: String,
    adminArchived: { type: Boolean, default: false },
    archivedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

orderSchema.index({ user: 1, paymentStatus: 1, createdAt: -1, _id: -1 });
orderSchema.index({ adminArchived: 1, paymentStatus: 1, createdAt: -1 });

module.exports = mongoose.model('Order', orderSchema);
