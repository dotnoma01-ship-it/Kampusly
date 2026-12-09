import { useEffect, useRef, useState } from "react";
import StudentSidebar from "../StudentSidebar";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Info,
  LockKeyhole,
  ShieldCheck,
  Wallet,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "../../../lib/api";
import "./FundWallet.css";

const quickAmounts = [1000, 2000, 5000, 10000];

function formatMoney(amount) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);
}

function FundWallet() {
  const navigate = useNavigate();
  const verificationStarted = useRef(false);

  const [amount, setAmount] = useState("");
  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState("success");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);

  const numericAmount = Number(amount);
  const serviceFee = 0;
  const totalAmount = numericAmount + serviceFee;

  function showNotice(message, type = "success") {
    setNotice(message);
    setNoticeType(type);
  }

  // Verify a payment when Flutterwave redirects the customer back.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    const transactionId = params.get("transaction_id");
    const txRef = params.get("tx_ref");
    const paymentStatus = params.get("status");

    if (!transactionId && !txRef && !paymentStatus) {
      return;
    }

    // Remove callback parameters from the address bar.
    window.history.replaceState(
      {},
      document.title,
      window.location.pathname
    );

    if (verificationStarted.current) {
      return;
    }

    verificationStarted.current = true;

    async function verifyPayment() {
      if (!transactionId || !txRef) {
        showNotice(
          paymentStatus === "cancelled"
            ? "You cancelled the payment. Your wallet has not been credited."
            : "Payment verification details are incomplete. Please check your wallet transaction history.",
          "error"
        );
        return;
      }

      setIsVerifying(true);

      try {
        const response = await apiRequest("/flutterwave/verify", {
          method: "POST",
          body: JSON.stringify({
            transactionId,
            tx_ref: txRef,
          }),
        });

        showNotice(
          response.message ||
            "Your payment was verified successfully."
        );

      } catch (error) {
        showNotice(
          error.message ||
            "We could not verify your payment. Check your wallet transaction history before trying again.",
          "error"
        );
      } finally {
        setIsVerifying(false);
      }
    }

    verifyPayment();
  }, []);

  function handleAmountChange(event) {
    const value = event.target.value;

    if (value === "" || /^\d*$/.test(value)) {
      setAmount(value);
      setNotice("");
    }
  }

  function handleQuickAmount(value) {
    setAmount(String(value));
    setNotice("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!Number.isSafeInteger(numericAmount) || numericAmount <= 0) {
      showNotice("Enter a valid whole Naira amount.", "error");
      return;
    }

    if (numericAmount < 100) {
      showNotice("The minimum funding amount is ₦100.", "error");
      return;
    }

    if (numericAmount > 1000000) {
      showNotice(
        "The maximum funding amount is ₦1,000,000.",
        "error"
      );
      return;
    }

    setIsSubmitting(true);
    setNotice("");

    try {
      const response = await apiRequest("/flutterwave/initialize", {
        method: "POST",
        body: JSON.stringify({
          amount: numericAmount,
        }),
      });

      if (!response.checkoutUrl) {
        throw new Error(
          "Flutterwave did not return a checkout link. Please try again."
        );
      }

      window.location.assign(response.checkoutUrl);

    } catch (error) {
      showNotice(
        error.message ||
          "Unable to start payment. Your wallet has not been credited.",
        "error"
      );

      setIsSubmitting(false);
    }
  }

  const busy = isSubmitting || isVerifying;

  return (
    <div className="ks-dashboard">
      <div className="ks-dashboard-body">
        <StudentSidebar />

        <main className="ks-dashboard-main kfw-page">
          <div className="kfw-container">

            <header className="kfw-header">
              <button
                type="button"
                className="kfw-back-button"
                onClick={() => navigate("/student/wallet")}
                aria-label="Back to wallet"
              >
                <ArrowLeft size={19} />
              </button>

              <div>
                <span className="kfw-eyebrow">WALLET SERVICES</span>
                <h1>Fund your wallet</h1>
                <p>Add money to your Kampusly wallet securely.</p>
              </div>
            </header>

            {notice && (
              <div
                className={`kfw-notice ${
                  noticeType === "error" ? "kfw-notice-error" : ""
                }`}
                role="status"
              >
                {noticeType === "error" ? (
                  <Info size={19} />
                ) : (
                  <CheckCircle2 size={19} />
                )}

                <span>{notice}</span>

                <button
                  type="button"
                  onClick={() => setNotice("")}
                  aria-label="Dismiss message"
                >
                  <X size={17} />
                </button>
              </div>
            )}

            {isVerifying && (
              <div className="kfw-notice" role="status">
                <Info size={19} />
                <span>
                  Verifying your Flutterwave payment. Please wait...
                </span>
              </div>
            )}

            <div className="kfw-layout">

              <section className="kfw-main-card">

                <div className="kfw-card-heading">
                  <span className="kfw-heading-icon">
                    <Wallet size={22} />
                  </span>

                  <div>
                    <h2>How much would you like to add?</h2>
                    <p>Choose an amount to continue.</p>
                  </div>
                </div>

                <form onSubmit={handleSubmit}>

                  <label
                    className="kfw-field-label"
                    htmlFor="fund-amount"
                  >
                    Funding amount
                  </label>

                  <div className="kfw-amount-input-wrap">
                    <span className="kfw-currency-symbol">₦</span>

                    <input
                      id="fund-amount"
                      type="number"
                      min="100"
                      max="1000000"
                      step="1"
                      inputMode="numeric"
                      placeholder="0"
                      value={amount}
                      onChange={handleAmountChange}
                      aria-describedby="fund-amount-help"
                      disabled={busy}
                    />
                  </div>

                  <p
                    className="kfw-field-help"
                    id="fund-amount-help"
                  >
                    Minimum ₦100 · Maximum ₦1,000,000
                  </p>

                  <div className="kfw-quick-amounts">
                    {quickAmounts.map((value) => (
                      <button
                        type="button"
                        key={value}
                        className={
                          numericAmount === value
                            ? "kfw-quick-amount kfw-quick-amount-active"
                            : "kfw-quick-amount"
                        }
                        onClick={() => handleQuickAmount(value)}
                        disabled={busy}
                      >
                        ₦{value.toLocaleString("en-NG")}
                      </button>
                    ))}
                  </div>

                  <div className="kfw-divider" />

                  <div className="kfw-payment-heading">
                    <h3>Payment method</h3>
                    <span>Secure checkout</span>
                  </div>

                  <div className="kfw-payment-info">
                    <ShieldCheck size={18} />

                    <p>
                      You will be redirected to Flutterwave's secure
                      checkout to select an available payment method,
                      such as card or bank transfer.
                    </p>
                  </div>

                  <button
                    type="submit"
                    className="kfw-submit-button"
                    disabled={busy}
                  >
                    {isSubmitting ? (
                      "Preparing secure checkout..."
                    ) : isVerifying ? (
                      "Verifying payment..."
                    ) : (
                      <>
                        Continue to payment
                        <ArrowRight size={18} />
                      </>
                    )}
                  </button>

                </form>
              </section>

              <aside className="kfw-summary-column">

                <section className="kfw-summary-card">
                  <span className="kfw-summary-eyebrow">
                    FUNDING SUMMARY
                  </span>

                  <h2>
                    {formatMoney(
                      numericAmount > 0 ? numericAmount : 0
                    )}
                  </h2>

                  <div className="kfw-summary-line">
                    <span>Funding amount</span>

                    <strong>
                      {formatMoney(
                        numericAmount > 0 ? numericAmount : 0
                      )}
                    </strong>
                  </div>

                  <div className="kfw-summary-line">
                    <span>Service fee</span>
                    <strong>{formatMoney(serviceFee)}</strong>
                  </div>

                  <div className="kfw-summary-divider" />

                  <div className="kfw-summary-total">
                    <span>Total payment</span>

                    <strong>
                      {formatMoney(
                        numericAmount > 0 ? totalAmount : 0
                      )}
                    </strong>
                  </div>

                  <div className="kfw-summary-destination">
                    <span className="kfw-destination-icon">
                      <Wallet size={19} />
                    </span>

                    <span>
                      <small>Funds will be added to</small>
                      <strong>Your Kampusly wallet</strong>
                    </span>
                  </div>
                </section>

                <section className="kfw-security-card">
                  <span className="kfw-security-icon">
                    <LockKeyhole size={20} />
                  </span>

                  <div>
                    <h3>Security first</h3>

                    <p>
                      Never share your card PIN, password, or
                      one-time verification code with anyone.
                    </p>
                  </div>
                </section>

                <button
                  type="button"
                  className="kfw-cancel-button"
                  onClick={() => navigate("/student/wallet")}
                >
                  Cancel and return to wallet
                </button>

              </aside>

            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

export default FundWallet;