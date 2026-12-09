import { ArrowLeft, MessageCircle, Package, ShoppingBag } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { apiRequest } from "../../../lib/api";
import "./MyOrders.css";

export default function MyOrders() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadOrders() {
      setLoading(true);
      setError("");
      try {
        const response = await apiRequest("/orders/mine");
        if (active) setOrders(response.orders || []);
      } catch (requestError) {
        if (active) setError(requestError.message || "Unable to load your orders.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadOrders();
    return () => { active = false; };
  }, []);

  return (
    <main className="kampusly-orders">
      <div className="orders-container">
        <header className="orders-header">
          <button
            type="button"
            className="orders-back-button"
            onClick={() => navigate("/student/dashboard")}
            aria-label="Back to dashboard"
          >
            <ArrowLeft size={20} />
          </button>

          <div className="orders-heading">
            <span className="orders-eyebrow">YOUR ACTIVITY</span>
            <h1>My Orders</h1>
            <p>Track wallet-paid purchases and their fulfilment status.</p>
          </div>

          <div className="orders-header-icon">
            <ShoppingBag size={24} />
          </div>
        </header>

        <section className="orders-content" aria-labelledby="orders-empty-title">
          {loading ? (
            <div className="orders-empty"><div className="orders-empty-icon"><Package size={34} /></div><h2>Loading orders</h2><p>Fetching your verified purchases.</p></div>
          ) : error ? (
            <div className="orders-empty" role="alert"><div className="orders-empty-icon"><Package size={34} /></div><h2>Orders unavailable</h2><p>{error}</p></div>
          ) : orders.length === 0 ? (
            <div className="orders-empty">
              <div className="orders-empty-icon"><Package size={34} /></div>
              <h2 id="orders-empty-title">No orders yet</h2>
              <p>Wallet-paid orders will appear here after checkout.</p>
              <button type="button" onClick={() => navigate("/student/services")}>Explore services</button>
            </div>
          ) : (
            <div className="orders-list">
              {orders.map((order) => (
                <article className="orders-row" key={order._id}>
                  <div>
                    <strong>{order.items?.[0]?.title || "Kampusly order"}</strong>
                    <span>{order.vendor?.name || "Kampusly vendor"} • {order.items?.[0]?.quantity || 1} item(s)</span>
                  </div>
                  <strong>₦{Number(order.totalAmount).toLocaleString("en-NG")}</strong>
                  <span className="orders-status">{order.status}</span>
                </article>
              ))}
            </div>
          )}

          <div className="orders-help-card">
            <div className="orders-help-icon">
              <MessageCircle size={22} />
            </div>
            <div>
              <h3>Already discussing a listing?</h3>
              <p>Continue your conversation with the seller in Kampusly messages.</p>
            </div>
            <button
              type="button"
              onClick={() => navigate("/student/messages")}
              aria-label="Open messages"
            >
              <MessageCircle size={20} />
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
