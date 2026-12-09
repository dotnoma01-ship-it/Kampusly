import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Building2, MessageCircle, Package, Pencil, WalletCards } from "lucide-react";
import { apiRequest, clearSession, getStoredProfile } from "../../lib/api";
import "./VendorDashboard.css";

const CATEGORY_LABELS = {
  seller: "Marketplace Seller",
  food_vendor: "Food Vendor",
  laundry_provider: "Laundry Service Provider",
  grocery_shopper: "Grocery Vendor",
  school_items_vendor: "School Items Vendor",
};

export default function VendorDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(getStoredProfile());
  const [vendor, setVendor] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [orderSummary, setOrderSummary] = useState({
    pendingOrders: 0,
    completedOrders: 0,
    revenue: 0,
    totalOrders: 0,
  });
  const [recentTransactions, setRecentTransactions] = useState([]);

  const loadDashboard = async () => {
    setLoading(true);
    setError("");
    try {
      const [me, vendorData, productData, ordersData] = await Promise.all([
        apiRequest("/auth/me"),
        apiRequest("/vendors/me"),
        apiRequest("/products?mine=true"),
        apiRequest("/orders/vendor/summary"),
      ]);
      setUser(me.user);
      setVendor(vendorData.vendor);
      setDraft(vendorData.vendor);
      setProducts(productData.products || []);
      setOrderSummary(ordersData.summary || orderSummary);
      setRecentTransactions(ordersData.recentTransactions || []);
    } catch (requestError) {
      setError(requestError.message || "Unable to load your vendor dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadDashboard(); }, []);

  const updateDraft = (event) => {
    const { name, value } = event.target;
    setDraft((current) => ({ ...current, [name]: value }));
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const response = await apiRequest("/vendors/me", {
        method: "PATCH",
        body: JSON.stringify({
          businessName: draft.businessName,
          description: draft.description,
          location: draft.location,
          phone: draft.phone,
          operatingHours: draft.operatingHours,
          pricing: draft.pricing,
        }),
      });
      setVendor(response.vendor);
      setDraft(response.vendor);
      setEditing(false);
    } catch (requestError) {
      setError(requestError.message || "Unable to update the business profile.");
    } finally {
      setSaving(false);
    }
  };

  const logout = () => {
    clearSession();
    navigate("/login", { replace: true });
  };

  if (loading) return <main className="vendor-page"><div className="vendor-loading">Loading vendor dashboard...</div></main>;

  return (
    <main className="vendor-page">
      <header className="vendor-topbar">
        <Link to="/" className="vendor-brand"><span>K</span><strong>kampusly</strong></Link>
        <div className="vendor-account"><span>{user?.name || "Vendor"}</span><button type="button" onClick={logout}>Log out</button></div>
      </header>

      <section className="vendor-layout">
        <aside className="vendor-sidebar">
          <div className="vendor-category">{CATEGORY_LABELS[user?.role] || "Vendor"}</div>
          <nav>
            <button type="button" className="active"><Building2 size={18} />Overview</button>
            <Link to="/student/services"><Package size={18} />Listings</Link>
            <Link to="/student/wallet"><WalletCards size={18} />Wallet</Link>
            <Link to="/student/messages"><MessageCircle size={18} />Messages</Link>
          </nav>
        </aside>

        <div className="vendor-content">
          {error && <div className="vendor-error" role="alert">{error}</div>}
          <div className="vendor-heading">
            <div><span>VENDOR DASHBOARD</span><h1>{vendor?.businessName || "My Business"}</h1></div>
            <button type="button" className="vendor-edit" onClick={() => setEditing((current) => !current)}><Pencil size={16} />{editing ? "Cancel" : "Edit profile"}</button>
          </div>

          {editing ? (
            <form className="vendor-profile-form" onSubmit={saveProfile}>
              <label>Business name<input name="businessName" value={draft?.businessName || ""} onChange={updateDraft} /></label>
              <label>Description<textarea name="description" value={draft?.description || ""} onChange={updateDraft} /></label>
              <label>Location<input name="location" value={draft?.location || ""} onChange={updateDraft} /></label>
              <label>Contact phone<input name="phone" value={draft?.phone || ""} onChange={updateDraft} /></label>
              <label>Operating days<input name="operatingDays" value={draft?.operatingHours?.days || ""} onChange={(event) => setDraft((current) => ({ ...current, operatingHours: { ...current.operatingHours, days: event.target.value } }))} /></label>
              {["laundry_provider"].includes(user?.role) && <label>Pricing<textarea name="pricing" value={draft?.pricing || ""} onChange={updateDraft} /></label>}
              <button type="submit" className="vendor-primary" disabled={saving}>{saving ? "Saving..." : "Save changes"}</button>
            </form>
          ) : (
            <>
              <section className="vendor-summary">
                <article><span>Active listings</span><strong>{products.filter((item) => item.status === "available").length}</strong></article>
                <article><span>All listings</span><strong>{products.length}</strong></article>
                <article><span>Pending orders</span><strong>{orderSummary.pendingOrders}</strong></article>
                <article><span>Completed orders</span><strong>{orderSummary.completedOrders}</strong></article>
                <article><span>Verified revenue</span><strong>₦{Number(orderSummary.revenue).toLocaleString("en-NG")}</strong></article>
              </section>

              <section className="vendor-grid">
                <article className="vendor-card">
                  <h2>Business profile</h2>
                  <p>{vendor?.description || "No business description has been added yet."}</p>
                  <dl>
                    <div><dt>Location</dt><dd>{vendor?.location || "Not set"}</dd></div>
                    <div><dt>Phone</dt><dd>{vendor?.phone || "Not set"}</dd></div>
                    <div><dt>Operating days</dt><dd>{vendor?.operatingHours?.days || "Not set"}</dd></div>
                  </dl>
                </article>
                <article className="vendor-card">
                  <h2>Recent listings</h2>
                  {products.length ? products.slice(0, 5).map((product) => (
                    <div className="vendor-listing" key={product._id}><span>{product.title}</span><strong>₦{Number(product.price).toLocaleString("en-NG")}</strong></div>
                  )) : <p>No listings yet. Use Listings to manage your catalog.</p>}
                </article>
                <article className="vendor-card">
                  <h2>Recent transactions</h2>
                  {recentTransactions.length ? recentTransactions.map((transaction) => (
                    <div className="vendor-listing" key={transaction._id}>
                      <span>{transaction.sender?.name || "Customer"}</span>
                      <strong>₦{Number(transaction.amount).toLocaleString("en-NG")}</strong>
                    </div>
                  )) : <p>No completed order payments yet.</p>}
                </article>
              </section>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
