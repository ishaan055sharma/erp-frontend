import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api, getErrorMessage } from "../../api/client";

interface ChallanItem {
  id: string;
  productNameSnapshot: string;
  skuSnapshot: string;
  unitPriceSnapshot: string;
  quantity: number;
}

interface ChallanDetailData {
  id: string;
  challanNumber: string;
  status: string;
  totalQuantity: number;
  createdAt: string;
  customer: { id: string; name: string; mobile: string };
  items: ChallanItem[];
}

export default function ChallanDetail() {
  const { id } = useParams();
  const [challan, setChallan] = useState<ChallanDetailData | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function load() {
    try {
      const res = await api.get(`/challans/${id}`);
      setChallan(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function handleConfirm() {
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      await api.post(`/challans/${id}/confirm`);
      setSuccess("Challan confirmed and stock deducted.");
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleCancel() {
    if (!confirm("Cancel this challan? If it was confirmed, stock will be restored.")) return;
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      await api.post(`/challans/${id}/cancel`);
      setSuccess("Challan cancelled.");
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (!challan) {
    return <p className="text-muted">Loading...</p>;
  }

  function badgeClass(s: string) {
    if (s === "CONFIRMED") return "badge badge-confirmed";
    if (s === "CANCELLED") return "badge badge-cancelled";
    return "badge badge-draft";
  }

  return (
    <div>
      <div className="page-header">
        <h2>
          {challan.challanNumber} <span className={badgeClass(challan.status)}>{challan.status}</span>
        </h2>
        <div style={{ display: "flex", gap: 10 }}>
          {challan.status === "DRAFT" && (
            <button className="btn btn-primary" onClick={handleConfirm} disabled={busy}>
              Confirm & Deduct Stock
            </button>
          )}
          {challan.status !== "CANCELLED" && (
            <button className="btn btn-danger" onClick={handleCancel} disabled={busy}>
              Cancel Challan
            </button>
          )}
        </div>
      </div>

      {error && <div className="error-banner">{error}</div>}
      {success && <div className="success-banner">{success}</div>}

      <div className="card">
        <div className="form-grid">
          <div>
            <div className="text-muted">Customer</div>
            <div>
              <Link to={`/customers/${challan.customer.id}`}>{challan.customer.name}</Link> (
              {challan.customer.mobile})
            </div>
          </div>
          <div>
            <div className="text-muted">Date</div>
            <div>{new Date(challan.createdAt).toLocaleString()}</div>
          </div>
          <div>
            <div className="text-muted">Total Quantity</div>
            <div>{challan.totalQuantity}</div>
          </div>
        </div>
      </div>

      <div className="section-title">Products</div>
      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>SKU</th>
              <th>Unit Price</th>
              <th>Quantity</th>
              <th>Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {challan.items.map((it) => (
              <tr key={it.id}>
                <td>{it.productNameSnapshot}</td>
                <td>{it.skuSnapshot}</td>
                <td>₹{it.unitPriceSnapshot}</td>
                <td>{it.quantity}</td>
                <td>₹{(Number(it.unitPriceSnapshot) * it.quantity).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
