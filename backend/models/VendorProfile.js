const mongoose = require("mongoose");

const vendorProfileSchema = new mongoose.Schema({
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    unique: true,
    index: true
  },
  category: {
    type: String,
    enum: ["seller", "food_vendor", "laundry_provider", "grocery_shopper", "school_items_vendor"],
    required: true,
    index: true
  },
  businessName: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 120
  },
  description: {
    type: String,
    trim: true,
    maxlength: 1500,
    default: ""
  },
  logo: {
    type: String,
    trim: true,
    maxlength: 2048,
    default: ""
  },
  location: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 200
  },
  phone: {
    type: String,
    required: true,
    trim: true,
    maxlength: 30
  },
  email: {
    type: String,
    trim: true,
    lowercase: true,
    maxlength: 254,
    default: ""
  },
  operatingHours: {
    days: { type: String, trim: true, maxlength: 120, default: "" },
    opensAt: { type: String, trim: true, maxlength: 20, default: "" },
    closesAt: { type: String, trim: true, maxlength: 20, default: "" }
  },
  foodCategories: [{ type: String, trim: true, maxlength: 60 }],
  laundryServices: [{ type: String, trim: true, maxlength: 60 }],
  groceryCategories: [{ type: String, trim: true, maxlength: 60 }],
  productCategories: [{ type: String, trim: true, maxlength: 60 }],
  services: [{ type: String, trim: true, maxlength: 60 }],
  pricing: {
    type: String,
    trim: true,
    maxlength: 1000,
    default: ""
  },
  deliveryAvailable: { type: Boolean, default: false },
  collectionAvailable: { type: Boolean, default: false }
}, {
  timestamps: true
});

module.exports = mongoose.model("VendorProfile", vendorProfileSchema);
