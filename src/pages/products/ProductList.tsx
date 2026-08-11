import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, getErrorMessage } from "../../api/client";

interface Product {
  id: string;
  name: string;
  sku: string;
  category?: string;
  unitPrice: string;
  currentStock: number;
  minStockAlert: number;
  location?: string;
}

export default function ProductList() {
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timeout = setTimeout(() => fetchProducts(), 300);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, lowStockOnly]);

  async function fetchProducts() {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/products", {
        params: { search, lowStock: lowStockOnly, limit: 50 },
      });
      setProducts(res.data.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h2>Products & Inventory</h2>
        <Link to="/products/new" className="btn btn-primary">
          + Add Product
        </Link>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="toolbar">
        <input
          placeholder="Search name, SKU, category..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 14 }}>
          <input
            type="checkbox"
            checked={lowStockOnly}
            onChange={(e) => setLowStockOnly(e.target.checked)}
          />
          Low stock only
        </label>
      </div>

      {loading ? (
        <p className="text-muted">Loading...</p>
      ) : products.length === 0 ? (
        <div className="empty-state">No products found.</div>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>SKU</th>
              <th>Category</th>
              <th>Unit Price</th>
              <th>Stock</th>
              <th>Location</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => {
              const low = p.currentStock <= p.minStockAlert;
              return (
                <tr key={p.id} onClick={() => navigate(`/products/${p.id}`)}>
                  <td>{p.name}</td>
                  <td>{p.sku}</td>
                  <td>{p.category || "-"}</td>
                  <td>₹{p.unitPrice}</td>
                  <td>
                    {p.currentStock}{" "}
                    {low && <span className="badge badge-lead">Low</span>}
                  </td>
                  <td>{p.location || "-"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}
