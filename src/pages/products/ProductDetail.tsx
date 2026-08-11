import { useEffect, useState, FormEvent } from "react";
import { useParams, Link } from "react-router-dom";
import { api, getErrorMessage } from "../../api/client";

interface StockMovement {
  id: string;
  quantity: number;
  type: "IN" | "OUT";
  reason?: string;
  createdAt: string;
}

interface ProductDetailData {
  id: string;
  name: string;
  sku: string;
  category?: string;
  unitPrice: string;
  currentStock: number;
  minStockAlert: number;
  location?: string;
  stockMovements: StockMovement[];
}

export default function ProductDetail() {
  const { id } = useParams();
  const [product, setProduct] = useState<ProductDetailData | null>(null);
  const [error, setError] = useState("");
  const [moveType, setMoveType] = useState<"IN" | "OUT">("IN");
  const [moveQty, setMoveQty] = useState("");
  const [moveReason, setMoveReason] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function load() {
    try {
      const res = await api.get(`/products/${id}`);
      setProduct(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function handleMovement(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await api.post(`/products/${id}/stock-movements`, {
        type: moveType,
        quantity: Number(moveQty),
        reason: moveReason || undefined,
      });
      setMoveQty("");
      setMoveReason("");
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (!product) {
    return <p className="text-muted">Loading...</p>;
  }

  const low = product.currentStock <= product.minStockAlert;

  return (
    <div>
      <div className="page-header">
        <h2>{product.name}</h2>
        <Link to={`/products/${id}/edit`} className="btn btn-secondary">
          Edit
        </Link>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="card">
        <div className="form-grid">
          <div>
            <div className="text-muted">SKU</div>
            <div>{product.sku}</div>
          </div>
          <div>
            <div className="text-muted">Category</div>
            <div>{product.category || "-"}</div>
          </div>
          <div>
            <div className="text-muted">Unit Price</div>
            <div>₹{product.unitPrice}</div>
          </div>
          <div>
            <div className="text-muted">Current Stock</div>
            <div>
              {product.currentStock} {low && <span className="badge badge-lead">Low stock</span>}
            </div>
          </div>
          <div>
            <div className="text-muted">Min Alert Qty</div>
            <div>{product.minStockAlert}</div>
          </div>
          <div>
            <div className="text-muted">Location</div>
            <div>{product.location || "-"}</div>
          </div>
        </div>
      </div>

      <div className="section-title">Record Stock Movement</div>
      <div className="card">
        <form onSubmit={handleMovement} className="challan-item-row" style={{ gridTemplateColumns: "auto 1fr 2fr auto" }}>
          <select value={moveType} onChange={(e) => setMoveType(e.target.value as "IN" | "OUT")}>
            <option value="IN">Stock IN</option>
            <option value="OUT">Stock OUT</option>
          </select>
          <input
            type="number"
            min="1"
            placeholder="Quantity"
            value={moveQty}
            onChange={(e) => setMoveQty(e.target.value)}
            required
          />
          <input
            placeholder="Reason (e.g. purchase received, damaged goods)"
            value={moveReason}
            onChange={(e) => setMoveReason(e.target.value)}
          />
          <button className="btn btn-primary" type="submit" disabled={saving}>
            {saving ? "Saving..." : "Record"}
          </button>
        </form>
      </div>

      <div className="section-title">Stock Movement Log</div>
      <div className="card">
        {product.stockMovements.length === 0 ? (
          <p className="text-muted">No stock movements yet.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Quantity</th>
                <th>Reason</th>
              </tr>
            </thead>
            <tbody>
              {product.stockMovements.map((m) => (
                <tr key={m.id}>
                  <td>{new Date(m.createdAt).toLocaleString()}</td>
                  <td>
                    <span className={m.type === "IN" ? "badge badge-active" : "badge badge-lead"}>
                      {m.type}
                    </span>
                  </td>
                  <td>{m.quantity}</td>
                  <td>{m.reason || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
