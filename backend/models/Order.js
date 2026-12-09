const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: true
  },
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 120
  },
  price: {
    type: Number,
    required: true,
    min: 1
  },
  quantity: {
    type: Number,
    required: true,
    min: 1,
    max: 10
  }
}, { _id: false });

const orderSchema = new mongoose.Schema({
  buyer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true
  },
  vendor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true
  },
  items: {
    type: [orderItemSchema],
    required: true,
    validate: {
      validator: items => items.length > 0,
      message: "An order must contain at least one item."
    }
  },
  totalAmount: {
    type: Number,
    required: true,
    min: 1
  },
  currency: {
    type: String,
    enum: ["NGN"],
    default: "NGN"
  },
  status: {
    type: String,
    enum: ["pending", "accepted", "preparing", "ready", "completed", "cancelled"],
    default: "pending",
    index: true
  },
  paymentStatus: {
    type: String,
    enum: ["pending", "paid", "failed", "refunded"],
    default: "paid",
    index: true
  },
  paymentReference: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  transaction: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Transaction"
  },
  notes: {
    type: String,
    trim: true,
    maxlength: 500,
    default: ""
  }
}, { timestamps: true });

orderSchema.index({ vendor: 1, status: 1, createdAt: -1 });
orderSchema.index({ buyer: 1, createdAt: -1 });

module.exports = mongoose.model("Order", orderSchema);
