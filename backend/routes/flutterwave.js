const express = require("express");
const crypto = require("crypto");
const mongoose = require("mongoose");

const Wallet = require("../models/Wallet");
const Transaction = require("../models/Transaction");
const Notification = require("../models/Notification");
const { protect } = require("../middleware/auth");

const router = express.Router();

const FLUTTERWAVE_API = "https://api.flutterwave.com/v3";
const MIN_AMOUNT = 100;
const MAX_AMOUNT = 1000000;

/**
 * Compare webhook secret hashes safely.
 */
function isValidWebhookHash(receivedHash) {
  const configuredHash = process.env.FLW_SECRET_HASH;

  if (!configuredHash || !receivedHash) {
    return false;
  }

  const received = Buffer.from(String(receivedHash));
  const expected = Buffer.from(String(configuredHash));

  if (received.length !== expected.length) {
    return false;
  }

  return crypto.timingSafeEqual(received, expected);
}

/**
 * Verify a transaction directly with Flutterwave.
 * Never trust the browser callback or webhook payload alone.
 */
async function verifyWithFlutterwave(transactionId) {
  if (!process.env.FLW_SECRET_KEY) {
    throw new Error("Flutterwave secret key is not configured.");
  }

  const response = await fetch(
    `${FLUTTERWAVE_API}/transactions/${encodeURIComponent(transactionId)}/verify`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${process.env.FLW_SECRET_KEY}`,
        "Content-Type": "application/json"
      },
      signal: AbortSignal.timeout(20000)
    }
  );

  const result = await response.json().catch(() => ({}));

  if (!response.ok || result.status !== "success" || !result.data) {
    throw new Error(
      result.message || "Flutterwave could not verify this payment."
    );
  }

  return result.data;
}

/**
 * Credit a wallet only when the verified payment matches
 * the pending Kampusly transaction.
 */
async function creditVerifiedPayment(providerData) {
  const txRef = String(providerData.tx_ref || "");
  const providerTransactionId = String(providerData.id || "");

  if (!txRef || !providerTransactionId) {
    throw new Error("The payment verification response is incomplete.");
  }

  const transaction = await Transaction.findOne({
    reference: txRef,
    type: "deposit"
  });

  if (!transaction) {
    throw new Error("The Kampusly payment reference was not found.");
  }

  if (transaction.status === "completed") {
    return {
      alreadyCredited: true,
      transaction
    };
  }

  if (transaction.status !== "pending") {
    throw new Error("This payment is no longer pending.");
  }

  const verifiedAmount = Number(providerData.amount);
  const expectedAmount = Number(transaction.amount);

  const isValidPayment =
    providerData.status === "successful" &&
    String(providerData.tx_ref) === transaction.reference &&
    String(providerData.currency).toUpperCase() === "NGN" &&
    Number.isFinite(verifiedAmount) &&
    verifiedAmount === expectedAmount;

  if (!isValidPayment) {
    throw new Error("The payment details could not be verified.");
  }

  const session = await mongoose.startSession();
  let result;

  try {
    await session.withTransaction(async () => {
      const currentTransaction = await Transaction.findOne({
        _id: transaction._id
      }).session(session);

      if (!currentTransaction) {
        throw new Error("The transaction could not be found.");
      }

      if (currentTransaction.status === "completed") {
        result = {
          alreadyCredited: true,
          transaction: currentTransaction
        };
        return;
      }

      if (currentTransaction.status !== "pending") {
        throw new Error("This payment is no longer pending.");
      }

      const wallet = await Wallet.findOne({
        _id: currentTransaction.wallet,
        status: "active"
      }).session(session);

      if (!wallet) {
        throw new Error("The wallet is unavailable or frozen.");
      }

      await Wallet.updateOne(
        {
          _id: wallet._id,
          status: "active"
        },
        {
          $inc: {
            balance: currentTransaction.amount
          }
        },
        {
          session
        }
      );

      currentTransaction.status = "completed";
      currentTransaction.providerTransactionId = providerTransactionId;
      currentTransaction.providerStatus = providerData.status;
      currentTransaction.verifiedAt = new Date();
      currentTransaction.processedAt = new Date();

      await currentTransaction.save({ session });

      await Notification.create(
        [
          {
            recipient: wallet.owner,
            type: "wallet",
            message: `Your wallet has been funded with ₦${currentTransaction.amount.toLocaleString("en-NG")}.`,
            relatedId: currentTransaction._id
          }
        ],
        { session }
      );

      result = {
        alreadyCredited: false,
        transaction: currentTransaction
      };
    });
  } finally {
    await session.endSession();
  }

  return result;
}

/**
 * PUBLIC WEBHOOK
 *
 * Keep this route above router.use(protect).
 */
router.post("/webhook", async (req, res) => {
  try {
    const receivedHash = req.headers["verif-hash"];

    if (!isValidWebhookHash(receivedHash)) {
      return res.status(401).json({
        success: false,
        message: "Invalid webhook signature."
      });
    }

    const event = req.body?.event;
    const providerTransactionId = req.body?.data?.id;

    if (event !== "charge.completed" || !providerTransactionId) {
      return res.status(200).json({
        success: true,
        message: "Webhook received."
      });
    }

    const verifiedPayment = await verifyWithFlutterwave(
      providerTransactionId
    );

    await creditVerifiedPayment(verifiedPayment);

    return res.status(200).json({
      success: true,
      message: "Webhook processed."
    });
  } catch (error) {
    console.error("Flutterwave webhook error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Webhook processing failed."
    });
  }
});

/**
 * All routes below this point require authentication.
 */
router.use(protect);

/**
 * INITIALISE WALLET FUNDING
 */
router.post("/initialize", async (req, res) => {
  try {
    if (!process.env.FLW_SECRET_KEY || !process.env.FLW_REDIRECT_URL) {
      return res.status(503).json({
        success: false,
        message: "Flutterwave is not fully configured."
      });
    }

    const amount = Number(req.body.amount);

    if (
      !Number.isSafeInteger(amount) ||
      amount < MIN_AMOUNT ||
      amount > MAX_AMOUNT
    ) {
      return res.status(400).json({
        success: false,
        message: `Enter a whole Naira amount between ₦${MIN_AMOUNT.toLocaleString("en-NG")} and ₦${MAX_AMOUNT.toLocaleString("en-NG")}.`
      });
    }

    const wallet = await Wallet.findOne({
      owner: req.user._id,
      status: "active"
    });

    if (!wallet) {
      return res.status(404).json({
        success: false,
        message: "Your active wallet could not be found."
      });
    }

    if (!req.user.email) {
      return res.status(400).json({
        success: false,
        message: "Your account needs a valid email address before funding."
      });
    }

    const txRef = `KMP-FUND-${crypto.randomUUID()}`;

    const transaction = await Transaction.create({
      reference: txRef,
      type: "deposit",
      sender: req.user._id,
      wallet: wallet._id,
      amount,
      currency: "NGN",
      status: "pending",
      description: "Kampusly wallet funding",
      paymentProvider: "flutterwave",
      providerStatus: "pending",
      providerCustomerEmail: req.user.email
    });

    const checkoutResponse = await fetch(
      `${FLUTTERWAVE_API}/payments`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.FLW_SECRET_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          tx_ref: txRef,
          amount,
          currency: "NGN",
          redirect_url: process.env.FLW_REDIRECT_URL,
          customer: {
            email: req.user.email,
            name: req.user.name || "Kampusly User"
          },
          customizations: {
            title: "Kampusly Wallet Funding",
            description: "Add funds to your Kampusly wallet"
          },
          meta: {
            kampusly_transaction_id: String(transaction._id),
            kampusly_user_id: String(req.user._id)
          }
        }),
        signal: AbortSignal.timeout(20000)
      }
    );

    const checkoutResult = await checkoutResponse.json().catch(() => ({}));

    if (
      !checkoutResponse.ok ||
      checkoutResult.status !== "success" ||
      !checkoutResult.data?.link
    ) {
      transaction.status = "failed";
      transaction.failureReason =
        checkoutResult.message || "Flutterwave checkout initialization failed.";

      await transaction.save();

      return res.status(502).json({
        success: false,
        message: "Unable to start Flutterwave checkout. Please try again."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Payment checkout created.",
      checkoutUrl: checkoutResult.data.link,
      reference: txRef
    });
  } catch (error) {
    console.error("Flutterwave initialization error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to initialize wallet funding."
    });
  }
});

/**
 * VERIFY PAYMENT AFTER THE CUSTOMER RETURNS FROM CHECKOUT
 */
router.post("/verify", async (req, res) => {
  try {
    const transactionId = String(req.body.transactionId || "");
    const txRef = String(req.body.tx_ref || "");

    if (!transactionId || !txRef) {
      return res.status(400).json({
        success: false,
        message: "Payment verification details are missing."
      });
    }

    const transaction = await Transaction.findOne({
      reference: txRef,
      type: "deposit"
    }).populate("wallet");

    if (
      !transaction ||
      !transaction.wallet ||
      String(transaction.wallet.owner) !== String(req.user._id)
    ) {
      return res.status(404).json({
        success: false,
        message: "This payment reference was not found for your account."
      });
    }

    if (transaction.status === "completed") {
      return res.status(200).json({
        success: true,
        message: "This payment has already been credited.",
        alreadyCredited: true
      });
    }

    const verifiedPayment = await verifyWithFlutterwave(transactionId);

    if (String(verifiedPayment.tx_ref) !== txRef) {
      return res.status(400).json({
        success: false,
        message: "The payment reference does not match."
      });
    }

    const result = await creditVerifiedPayment(verifiedPayment);

    return res.status(200).json({
      success: true,
      message: result.alreadyCredited
        ? "This payment has already been credited."
        : "Your wallet has been funded successfully.",
      alreadyCredited: result.alreadyCredited
    });
  } catch (error) {
    console.error("Flutterwave verification error:", error.message);

    return res.status(400).json({
      success: false,
      message: error.message || "Payment verification failed."
    });
  }
});

module.exports = router;