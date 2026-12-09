const express = require("express");
const mongoose = require("mongoose");
const VendorProfile = require("../models/VendorProfile");
const User = require("../models/User");
const Product = require("../models/Product");
const { protect, vendorOnly } = require("../middleware/auth");

const router = express.Router();

router.use(protect);

router.get("/me", vendorOnly, async (req, res) => {
  const profile = await VendorProfile.findOne({ owner: req.user._id })
    .populate("owner", "name username avatar location role");

  if (!profile) {
    return res.status(404).json({
      success: false,
      message: "Vendor profile not found."
    });
  }

  res.json({ success: true, vendor: profile });
});

router.patch("/me", vendorOnly, async (req, res, next) => {
  try {
    const allowed = [
      "businessName", "description", "logo", "location", "phone", "email",
      "operatingHours", "foodCategories", "laundryServices",
      "groceryCategories", "productCategories", "services", "pricing",
      "deliveryAvailable", "collectionAvailable"
    ];
    const updates = {};

    for (const key of allowed) {
      if (Object.prototype.hasOwnProperty.call(req.body, key)) {
        updates[key] = req.body[key];
      }
    }

    if (updates.businessName !== undefined &&
        (typeof updates.businessName !== "string" ||
         updates.businessName.trim().length < 2 ||
         updates.businessName.length > 120)) {
      return res.status(400).json({
        success: false,
        message: "Business name must contain 2 to 120 characters."
      });
    }

    if (updates.location !== undefined &&
        (typeof updates.location !== "string" ||
         updates.location.trim().length < 2 ||
         updates.location.length > 200)) {
      return res.status(400).json({
        success: false,
        message: "Business location must contain 2 to 200 characters."
      });
    }

    if (updates.phone !== undefined &&
        (typeof updates.phone !== "string" ||
         updates.phone.trim().length < 1 ||
         updates.phone.length > 30)) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid contact phone number."
      });
    }

    const profile = await VendorProfile.findOneAndUpdate(
      { owner: req.user._id },
      { $set: updates },
      { new: true, runValidators: true }
    ).populate("owner", "name username avatar location role");

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Vendor profile not found."
      });
    }

    res.json({
      success: true,
      message: "Business profile updated.",
      vendor: profile
    });
  } catch (error) {
    next(error);
  }
});

router.get("/:userId", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.userId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid vendor ID."
    });
  }

  const profile = await VendorProfile.findOne({ owner: req.params.userId })
    .populate("owner", "name username avatar location role");

  if (!profile) {
    return res.status(404).json({
      success: false,
      message: "Vendor profile not found."
    });
  }

  const listings = await Product.find({
    seller: req.params.userId,
    status: "available"
  })
    .sort({ createdAt: -1 })
    .limit(50);

  res.json({
    success: true,
    vendor: profile,
    listings
  });
});

module.exports = router;
