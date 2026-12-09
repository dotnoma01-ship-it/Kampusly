const express = require("express");
const User = require("../models/User");
const Wallet = require("../models/Wallet");
const { protect } = require("../middleware/auth");
const createToken = require("../utils/createToken");
const publicUser = require("../utils/publicUser");
const VendorProfile = require("../models/VendorProfile");

const router = express.Router();

router.post("/register", async (req, res, next) => {
  try {
    const { name, username, email, password, role, vendorProfile } = req.body;

    if (!name || !username || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, username, email and password are required."
      });
    }

    if (String(password).length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters."
      });
    }

    if (!/^[a-zA-Z0-9_.]{3,24}$/.test(String(username))) {
      return res.status(400).json({
        success: false,
        message: "Username must be 3–24 characters and use letters, numbers, dots or underscores."
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const normalizedUsername = String(username).trim().toLowerCase();

    const existing = await User.findOne({
      $or: [
        { email: normalizedEmail },
        { username: normalizedUsername }
      ]
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: "That email or username is already registered."
      });
    }

    const allowedRegistrationRoles = new Set([
      "student", "seller", "food_vendor", "laundry_provider", "grocery_shopper", "school_items_vendor"
    ]);
    const safeRole = allowedRegistrationRoles.has(role) ? role : "student";
    const vendorRoles = new Set([
      "seller", "food_vendor", "laundry_provider", "grocery_shopper", "school_items_vendor"
    ]);

    if (vendorRoles.has(safeRole)) {
      if (!vendorProfile || typeof vendorProfile !== "object") {
        return res.status(400).json({
          success: false,
          message: "Complete the business information for your vendor account."
        });
      }

      const requiredBusinessFields = ["businessName", "location", "phone"];
      const missingBusinessFields = requiredBusinessFields.filter(
        field => typeof vendorProfile[field] !== "string" ||
          vendorProfile[field].trim().length < (field === "businessName" ? 2 : 1)
      );

      if (missingBusinessFields.length) {
        return res.status(400).json({
          success: false,
          message: "Business name, location and contact phone are required."
        });
      }
    }

    const user = await User.create({
      name: String(name).trim(),
      username: normalizedUsername,
      email: normalizedEmail,
      password,
      role: safeRole
    });

    try {
      await Wallet.create({ owner: user._id });
    } catch (walletError) {
      await User.findByIdAndDelete(user._id);
      throw walletError;
    }

    if ([
      "seller",
      "food_vendor",
      "laundry_provider",
      "grocery_shopper",
      "school_items_vendor"
    ].includes(safeRole)) {
      try {
        await VendorProfile.create({
          owner: user._id,
          category: safeRole,
          businessName: vendorProfile.businessName,
          description: vendorProfile.description || "",
          logo: vendorProfile.logo || "",
          location: vendorProfile.location,
          phone: vendorProfile.phone,
          email: vendorProfile.email || normalizedEmail,
          operatingHours: {
            days: vendorProfile.operatingHours?.days || "",
            opensAt: vendorProfile.operatingHours?.opensAt || "",
            closesAt: vendorProfile.operatingHours?.closesAt || ""
          },
          foodCategories: Array.isArray(vendorProfile.foodCategories) ? vendorProfile.foodCategories : [],
          laundryServices: Array.isArray(vendorProfile.laundryServices) ? vendorProfile.laundryServices : [],
          groceryCategories: Array.isArray(vendorProfile.groceryCategories) ? vendorProfile.groceryCategories : [],
          productCategories: Array.isArray(vendorProfile.productCategories) ? vendorProfile.productCategories : [],
          services: Array.isArray(vendorProfile.services) ? vendorProfile.services : [],
          pricing: vendorProfile.pricing || "",
          deliveryAvailable: Boolean(vendorProfile.deliveryAvailable),
          collectionAvailable: Boolean(vendorProfile.collectionAvailable)
        });
      } catch (profileError) {
        await Promise.all([
          User.findByIdAndDelete(user._id),
          Wallet.deleteOne({ owner: user._id }),
          VendorProfile.deleteOne({ owner: user._id })
        ]);
        throw profileError;
      }
    }

    return res.status(201).json({
      success: true,
      message: "Your Kampusly account has been created.",
      token: createToken(user._id),
      user: publicUser(user)
    });
  } catch (error) {
    next(error);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required."
      });
    }

    const user = await User.findOne({
      email: String(email).trim().toLowerCase()
    }).select("+password");

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: "Incorrect email or password."
      });
    }

    if (user.status !== "active") {
      return res.status(403).json({
        success: false,
        message: "This account is currently unavailable."
      });
    }

    return res.json({
      success: true,
      message: "Login successful.",
      token: createToken(user._id),
      user: publicUser(user)
    });
  } catch (error) {
    next(error);
  }
});

router.get("/me", protect, async (req, res) => {
  res.json({
    success: true,
    user: publicUser(req.user)
  });
});

module.exports = router;
