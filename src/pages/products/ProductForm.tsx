import { useEffect, useState, FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api, getErrorMessage } from "../../api/client";

export default function ProductForm() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    sku: "",
    category: "",
    unitPrice: "",
    currentStock: "0",
    minStockAlert: "0",
    location: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isEdit) {
      api.get(`/products/${id}`).then((res) => {
        const p = res.data;
        setForm({
          name: p.name || "",
          sku: p.sku || "",
          category: p.category || "",
          unitPrice: String(p.unitPrice ?? ""),
          currentStock: String(p.currentStock ?? "0"),
          minStockAlert: String(p.minStockAlert ?? "0"),
          location: p.location || "",
        });
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  function update(field: string, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const payload = {
        ...form,
        unitPrice: Number(form.unitPrice),
        currentStock: Number(form.currentStock),
        minStockAlert: Number(form.minStockAlert),
      };
      if (isEdit) {
        // currentStock is intentionally not editable here - stock changes
        // go through the dedicated "record stock movement" action instead.
        const { currentStock, ...editable } = payload;
        await api.put(`/products/${id}`, editable);
        navigate(`/products/${id}`);
      } else {
        const res = await api.post("/products", payload);
        navigate(`/products/${res.data.id}`);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h2>{isEdit ? "Edit Product" : "Add Product"}</h2>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <form className="card" onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="field">
            <label>Product Name *</label>
            <input value={form.name} onChange={(e) => update("name", e.target.value)} required />
          </div>
          <div className="field">
            <label>SKU / Code *</label>
            <input value={form.sku} onChange={(e) => update("sku", e.target.value)} required disabled={isEdit} />
          </div>
          <div className="field">
            <label>Category</label>
            <input value={form.category} onChange={(e) => update("category", e.target.value)} />
          </div>
          <div className="field">
            <label>Unit Price *</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={form.unitPrice}
              onChange={(e) => update("unitPrice", e.target.value)}
              required
            />
          </div>
          {!isEdit && (
            <div className="field">
              <label>Starting Stock</label>
              <input
                type="number"
                min="0"
                value={form.currentStock}
                onChange={(e) => update("currentStock", e.target.value)}
              />
            </div>
          )}
          <div className="field">
            <label>Minimum Stock Alert Qty</label>
            <input
              type="number"
              min="0"
              value={form.minStockAlert}
              onChange={(e) => update("minStockAlert", e.target.value)}
            />
          </div>
          <div className="field">
            <label>Location / Warehouse</label>
            <input value={form.location} onChange={(e) => update("location", e.target.value)} />
          </div>
        </div>

        {isEdit && (
          <p className="text-muted" style={{ marginTop: 10 }}>
            To change stock quantity, use "Record Stock Movement" on the product detail page instead.
          </p>
        )}

        <div style={{ marginTop: 18, display: "flex", gap: 10 }}>
          <button className="btn btn-primary" type="submit" disabled={loading}>
            {loading ? "Saving..." : isEdit ? "Save Changes" : "Add Product"}
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
