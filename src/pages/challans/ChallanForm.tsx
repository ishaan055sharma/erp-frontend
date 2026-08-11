import { useEffect, useState, FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { api, getErrorMessage } from "../../api/client";

interface Customer {
  id: string;
  name: string;
  mobile: string;
}

interface Product {
  id: string;
  name: string;
  sku: string;
  currentStock: number;
  unitPrice: string;
}

interface LineItem {
  productId: string;
  quantity: string;
}

export default function ChallanForm() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [items, setItems] = useState<LineItem[]>([{ productId: "", quantity: "" }]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Load enough customers/products for a simple dropdown.
    // For a very large catalog you'd want a searchable async select instead.
    api.get("/customers", { params: { limit: 100 } }).then((res) => setCustomers(res.data.data));
    api.get("/products", { params: { limit: 200 } }).then((res) => setProducts(res.data.data));
  }, []);

  function updateItem(index: number, field: keyof LineItem, value: string) {
    setItems((prev) => prev.map((it, i) => (i === index ? { ...it, [field]: value } : it)));
  }

  function addRow() {
    setItems((prev) => [...prev, { productId: "", quantity: "" }]);
  }

  function removeRow(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  function productStock(productId: string) {
    return products.find((p) => p.id === productId)?.currentStock;
  }

  async function submit(status: "DRAFT" | "CONFIRMED") {
    setError("");

    if (!customerId) {
      setError("Please select a customer");
      return;
    }
    const validItems = items.filter((it) => it.productId && it.quantity);
    if (validItems.length === 0) {
      setError("Add at least one product with a quantity");
      return;
    }

    setLoading(true);
    try {
      const res = await api.post("/challans", {
        customerId,
        status,
        items: validItems.map((it) => ({
          productId: it.productId,
          quantity: Number(it.quantity),
        })),
      });
      navigate(`/challans/${res.data.id}`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    submit("DRAFT");
  }

  return (
    <div>
      <div className="page-header">
        <h2>New Sales Challan</h2>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <form className="card" onSubmit={handleSubmit}>
        <div className="field">
          <label>Customer *</label>
          <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} required>
            <option value="">Select a customer...</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.mobile})
              </option>
            ))}
          </select>
        </div>

        <div className="section-title">Products</div>

        {items.map((item, index) => {
          const stock = productStock(item.productId);
          return (
            <div key={index} className="challan-item-row">
              <div className="field">
                <label>Product</label>
                <select
                  value={item.productId}
                  onChange={(e) => updateItem(index, "productId", e.target.value)}
                >
                  <option value="">Select product...</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sku}) — {p.currentStock} in stock
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Quantity{stock !== undefined ? ` (avail: ${stock})` : ""}</label>
                <input
                  type="number"
                  min="1"
                  value={item.quantity}
                  onChange={(e) => updateItem(index, "quantity", e.target.value)}
                />
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => removeRow(index)}
                disabled={items.length === 1}
              >
                Remove
              </button>
            </div>
          );
        })}

        <button type="button" className="btn btn-secondary btn-sm" onClick={addRow}>
          + Add another product
        </button>

        <div style={{ marginTop: 20, display: "flex", gap: 10 }}>
          <button className="btn btn-secondary" type="submit" disabled={loading}>
            {loading ? "Saving..." : "Save as Draft"}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={loading}
            onClick={() => submit("CONFIRMED")}
          >
            {loading ? "Saving..." : "Confirm & Deduct Stock"}
          </button>
        </div>
        <p className="text-muted" style={{ marginTop: 10 }}>
          Confirming immediately reduces stock for each product. If any product doesn't have enough
          stock, the whole challan will be rejected with an error.
        </p>
      </form>
    </div>
  );
}
