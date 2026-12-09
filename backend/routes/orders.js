const express = require("express");
const mongoose = require("mongoose");
const crypto = require("crypto");
const Order = require("../models/Order");
const Product = require("../models/Product");
const Wallet = require("../models/Wallet");
const Transaction = require("../models/Transaction");
const Notification = require("../models/Notification");
const { protect, vendorOnly } = require("../middleware/auth");

const router = express.Router();
router.use(protect);

router.get("/mine", async (req, res, next) => {
  try {
    const orders = await Order.find({ buyer: req.user._id })
      .populate("vendor", "name username")
      .populate("items.product", "title category")
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({ success: true, orders });
  } catch (error) {
    next(error);
  }
});

router.get("/vendor/summary", vendorOnly, async (req, res, next) => {
  try {
    const [statusCounts, revenue, recentOrders, recentTransactions] = await Promise.all([
      Order.aggregate([
        { $match: { vendor: req.user._id } },
        { $group: { _id: "$status", count: { $sum: 1 } } }
      ]),
      Order.aggregate([
        {
          $match: {
            vendor: req.user._id,
            paymentStatus: "paid",
            status: "completed"
          }
        },
        { $group: { _id: null, total: { $sum: "$totalAmount" } } }
      ]),
      Order.find({ vendor: req.user._id })
        .populate("buyer", "name username")
        .sort({ createdAt: -1 })
        .limit(5),
      Transaction.find({
        recipient: req.user._id,
        type: "transfer",
        status: "completed"
      })
        .populate("sender", "name username")
        .sort({ createdAt: -1 })
        .limit(5)
    ]);

    const counts = Object.fromEntries(statusCounts.map(row => [row._id, row.count]));
    res.json({
      success: true,
      summary: {
        pendingOrders: counts.pending || 0,
        completedOrders: counts.completed || 0,
        revenue: revenue[0]?.total || 0,
        totalOrders: statusCounts.reduce((sum, row) => sum + row.count, 0)
      },
      recentOrders,
      recentTransactions
    });
  } catch (error) {
    next(error);
  }
});

router.post("/", async (req, res, next) => {
  const productId = String(req.body.productId || "").trim();
  const quantity = Number(req.body.quantity || 1);
  const notes = typeof req.body.notes === "string" ? req.body.notes.trim().slice(0, 500) : "";

  if (!mongoose.isValidObjectId(productId)) {
    return res.status(400).json({ success: false, message: "A valid listing is required." });
  }

  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 10) {
    return res.status(400).json({ success: false, message: "Quantity must be between 1 and 10." });
  }

  const session = await mongoose.startSession();

  try {
    let order;

    await session.withTransaction(async () => {
      const product = await Product.findOne({
        _id: productId,
        status: "available"
      }).session(session);

      if (!product) {
        throw Object.assign(new Error("This listing is no longer available."), { status: 404 });
      }

      if (product.seller.equals(req.user._id)) {
        throw Object.assign(new Error("You cannot place an order with your own listing."), { status: 400 });
      }

      const [buyerWallet, vendorWallet] = await Promise.all([
        Wallet.findOne({ owner: req.user._id, status: "active" }).session(session),
        Wallet.findOne({ owner: product.seller, status: "active" }).session(session)
      ]);

      if (!buyerWallet) {
        throw Object.assign(new Error("Your active wallet could not be found."), { status: 404 });
      }

      if (!vendorWallet) {
        throw Object.assign(new Error("The seller's wallet is unavailable."), { status: 400 });
      }

      const totalAmount = product.price * quantity;

      if (buyerWallet.balance < totalAmount) {
        throw Object.assign(new Error("Insufficient wallet balance. Fund your wallet and try again."), { status: 400 });
      }

      buyerWallet.balance -= totalAmount;
      vendorWallet.balance += totalAmount;
      await buyerWallet.save({ session });
      await vendorWallet.save({ session });

      const paymentReference = `KMP-ORDER-${crypto.randomUUID()}`;
      const transferRows = await Transaction.create([{
        reference: paymentReference,
        type: "transfer",
        sender: req.user._id,
        recipient: product.seller,
        wallet: buyerWallet._id,
        amount: totalAmount,
        currency: "NGN",
        status: "completed",
        description: `Order payment: ${product.title}`
      }], { session });

      const orderRows = await Order.create([{
        buyer: req.user._id,
        vendor: product.seller,
        items: [{
          product: product._id,
          title: product.title,
          price: product.price,
          quantity
        }],
        totalAmount,
        status: "pending",
        paymentStatus: "paid",
        paymentReference,
        transaction: transferRows[0]._id,
        notes
      }], { session });

      order = orderRows[0];
    });

    try {
      await Notification.create({
        recipient: order.vendor,
        actor: req.user._id,
        type: "order",
        relatedId: order._id,
        message: `${req.user.name} placed an order for ₦${order.totalAmount.toLocaleString("en-NG")}.`
      });
    } catch (notificationError) {
      console.error("Order notification could not be created:", notificationError.message);
    }

    res.status(201).json({
      success: true,
      message: "Order placed and wallet payment completed.",
      order
    });
  } catch (error) {
    next(error);
  } finally {
    await session.endSession();
  }
});

router.patch("/:id/status", vendorOnly, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid order ID." });
    }

    const status = String(req.body.status || "").trim();
    if (!["accepted", "preparing", "ready", "completed", "cancelled"].includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid order status." });
    }

    const order = await Order.findOne({ _id: req.params.id, vendor: req.user._id });
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    if (order.paymentStatus !== "paid") {
      return res.status(400).json({ success: false, message: "Only paid orders can be updated." });
    }

    order.status = status;
    await order.save();

    res.json({ success: true, message: "Order status updated.", order });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
