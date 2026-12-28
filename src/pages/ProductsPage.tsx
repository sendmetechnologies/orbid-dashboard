import { useMemo, useState } from 'react';
import { Check, FolderPlus, ImagePlus, Pencil, Plus, Star, Trash2, X } from 'lucide-react';
import { useApp } from '../state/store';
import type { CategoryRecord, ProductRecord, ProductStatus } from '../lib/types';
import {
  Badge,
  Button,
  ConfirmModal,
  EmptyState,
  Field,
  FormRow,
  Modal,
  PageHeader,
  Panel,
  SearchBar,
  Select,
  StatCard,
  TextArea,
  TextInput,
} from '../components/ui';
import { formatCount, formatNaira } from '../lib/format';

type View = 'catalogue' | 'approvals' | 'categories';

const STATUS_TONE: Record<ProductStatus, 'success' | 'warning' | 'danger' | 'neutral'> = {
  live: 'success', pending: 'warning', rejected: 'danger', removed: 'danger', draft: 'neutral',
};

interface ProductForm {
  title: string;
  description: string;
  vendorId: string;
  category: string;
  subcategory: string;
  price: string;
  stock: string;
  images: string[];
}

const emptyForm = (vendorId: string): ProductForm => ({
  title: '', description: '', vendorId, category: 'Electronics', subcategory: '', price: '', stock: '', images: ['Front'],
});

function ProductsView({ view }: { view: View }) {
  const { data, backend, attempt, toast, busyLabel } = useApp();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'all' | ProductStatus>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ProductRecord | null>(null);
  const [form, setForm] = useState<ProductForm>(() => emptyForm(data.vendors[0]?.id ?? ''));
  const [rejectTarget, setRejectTarget] = useState<ProductRecord | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [removeTarget, setRemoveTarget] = useState<ProductRecord | null>(null);
  const [categoryName, setCategoryName] = useState('');
  const [categoryParent, setCategoryParent] = useState('');

  const parents = data.categories.filter((c) => !c.parentId);
  const filtered = useMemo(() => data.products.filter((p) => {
    const q = query.trim().toLowerCase();
    const matchesQuery = !q || [p.title, p.vendor, p.category, p.id].some((v) => v.toLowerCase().includes(q));
    const matchesStatus = status === 'all' || p.status === status;
    return matchesQuery && matchesStatus;
  }), [data.products, query, status]);
  const pending = data.products.filter((p) => p.status === 'pending');
  const live = data.products.filter((p) => p.status === 'live');
  const lowStock = live.filter((p) => p.stock > 0 && p.stock <= 8);
  const outOfStock = live.filter((p) => p.stock === 0);
  const featuredCount = data.products.filter((p) => p.featured).length;
  const hasProducts = data.products.length > 0;

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm(data.vendors[0]?.id ?? ''));
    setFormOpen(true);
  };

  const openEdit = (product: ProductRecord) => {
    setEditing(product);
    setForm({
      title: product.title,
      description: product.description,
      vendorId: product.vendorId,
      category: product.category,
      subcategory: product.subcategory,
      price: String(product.price),
      stock: String(product.stock),
      images: [...product.images],
    });
    setFormOpen(true);
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.price || Number(form.price) <= 0) {
      toast('Enter a product name and a positive price.', 'danger');
      return;
    }
    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      vendorId: form.vendorId,
      category: form.category,
      subcategory: form.subcategory.trim() || 'General',
      price: Number(form.price),
      stock: Math.max(0, Number(form.stock) || 0),
      images: form.images,
    };
    if (editing) {
      await attempt('Update product', 'BE-023', () => backend.products.update(editing.id, payload));
    } else {
      await attempt('Create product', 'BE-022', () => backend.products.create(payload));
    }
    setFormOpen(false);
  };

  const toggleFeature = (product: ProductRecord) => {
    void attempt(product.featured ? 'Unfeature product' : 'Feature product', 'BE-029', () => backend.products.setFeatured(product.id, !product.featured));
  };

  const removeProduct = () => {
    if (!removeTarget) return;
    void attempt('Remove product', 'BE-027', () => backend.products.remove(removeTarget.id, 'Removed by admin review'));
  };

  const restoreProduct = (product: ProductRecord) => {
    void attempt('Restore product', 'BE-028', () => backend.products.restore(product.id));
  };

  const approveProduct = (product: ProductRecord) => {
    void attempt('Approve product', 'BE-025', () => backend.products.approve(product.id));
  };

  const rejectProduct = async () => {
    if (!rejectTarget) return;
    await attempt('Reject product', 'BE-026', () => backend.products.reject(rejectTarget.id, rejectReason.trim()));
    setRejectTarget(null);
    setRejectReason('');
  };

  const addCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = categoryName.trim();
    if (!name) { toast('Enter a category name.', 'danger'); return; }
    await attempt('Create category', 'BE-032', () => backend.categories.create({ name, parentId: categoryParent || null }));
    setCategoryName('');
  };

  const toggleCategory = (category: CategoryRecord) => {
    void attempt('Set category visibility', 'BE-033', () => backend.categories.setVisibility(category.id, !category.active));
  };

  return (
    <div className="page">
      <PageHeader
        title={view === 'catalogue' ? 'Product catalogue' : view === 'approvals' ? 'Product approvals' : 'Categories & subcategories'}
        subtitle={
          view === 'catalogue'
            ? 'Manage names, descriptions, prices, images, stock and homepage featuring.'
            : view === 'approvals'
              ? 'Review vendor product submissions before they go live.'
              : 'Organise product categories and subcategories.'
        }
        actions={view === 'catalogue' ? <Button variant="primary" icon={<Plus size={16} />} onClick={openAdd}>Add product</Button> : undefined}
      />

      {view === 'catalogue' && (
        <>
          <div className="stat-row">
            <StatCard label="Live products" value={hasProducts ? formatCount(live.length) : '—'} detail={hasProducts ? `${featuredCount} featured on homepage` : 'Pending backend — BE-020'} tone="success" />
            <StatCard label="Pending approval" value={hasProducts ? formatCount(pending.length) : '—'} detail={hasProducts ? 'Vendor submissions awaiting review' : 'Pending backend — BE-020'} tone="warning" />
            <StatCard label="Low stock" value={hasProducts ? formatCount(lowStock.length) : '—'} detail={hasProducts ? '8 units or fewer' : 'Pending backend — BE-030'} tone="info" />
            <StatCard label="Out of stock" value={hasProducts ? formatCount(outOfStock.length) : '—'} detail={hasProducts ? 'Needs vendor restock' : 'Pending backend — BE-030'} tone="danger" />
          </div>

          <Panel flush>
            <div className="table-toolbar">
              <SearchBar value={query} onChange={setQuery} placeholder="Search product, vendor or ID" />
              <div className="toolbar-right">
                <Select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} aria-label="Filter product status">
                  <option value="all">All statuses</option>
                  <option value="live">Live</option>
                  <option value="pending">Pending</option>
                  <option value="rejected">Rejected</option>
                  <option value="removed">Removed</option>
                  <option value="draft">Draft</option>
                </Select>
                <Badge tone="neutral">{filtered.length} shown</Badge>
              </div>
            </div>

            {filtered.length ? (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Vendor</th>
                      <th>Category</th>
                      <th className="num">Price</th>
                      <th className="num">Stock</th>
                      <th>Status</th>
                      <th className="align-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((product) => (
                      <tr key={product.id}>
                        <td>
                          <div className="product-cell">
                            <span className="product-thumb" aria-hidden="true">{product.title.slice(0, 2).toUpperCase()}</span>
                            <div>
                              <strong>{product.title}</strong>
                              <span className="mono muted">{product.id} · {product.images.length} image{product.images.length === 1 ? '' : 's'}</span>
                            </div>
                          </div>
                        </td>
                        <td>{product.vendor}</td>
                        <td>{product.category}<span className="muted"> / {product.subcategory}</span></td>
                        <td className="num">{formatNaira(product.price)}</td>
                        <td className="num">
                          <span className={product.stock === 0 ? 'stock-out' : product.stock <= 8 ? 'stock-low' : ''}>{product.stock}</span>
                        </td>
                        <td>
                          <Badge tone={STATUS_TONE[product.status]} dot>{product.status}</Badge>
                          {product.flagReason && <span className="flag-note">{product.flagReason}</span>}
                        </td>
                        <td>
                          <div className="row-actions">
                            <button type="button" className={product.featured ? 'icon-btn is-active' : 'icon-btn'} onClick={() => toggleFeature(product)} aria-label={product.featured ? `Unfeature ${product.title}` : `Feature ${product.title}`} title={product.featured ? 'Featured on homepage' : 'Feature on homepage'}>
                              <Star size={15} fill={product.featured ? 'currentColor' : 'none'} />
                            </button>
                            <button type="button" className="icon-btn" onClick={() => openEdit(product)} aria-label={`Edit ${product.title}`} title="Edit product">
                              <Pencil size={15} />
                            </button>
                            {product.status === 'removed' ? (
                              <Button variant="ghost" size="sm" onClick={() => restoreProduct(product)}>Restore</Button>
                            ) : (
                              <button type="button" className="icon-btn icon-btn-danger" onClick={() => setRemoveTarget(product)} aria-label={`Remove ${product.title}`} title="Remove prohibited or misleading product">
                                <Trash2 size={15} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState
                title="No products match this view"
                description={hasProducts ? 'Adjust the search or status filter, or add a new product to the catalogue.' : 'No products yet — the catalogue loads through BE-020 (see docs/BACKEND_EXPECTATIONS.md) once the backend is connected.'}
                action={<Button variant="primary" onClick={openAdd}>Add product</Button>}
              />
            )}
          </Panel>
        </>
      )}

      {view === 'approvals' && (
        <div className="approval-grid">
          {pending.length ? pending.map((product) => (
            <Panel key={product.id} title={product.title} subtitle={`${product.vendor} · ${product.id}`} actions={<Badge tone="warning">Pending review</Badge>}>
              <div className="approval-body">
                <div className="image-row">
                  {product.images.map((img) => <span className="image-tile" key={img}>{img}</span>)}
                </div>
                <p className="approval-desc">{product.description}</p>
                <div className="approval-meta">
                  <span><strong>Category</strong>{product.category} / {product.subcategory}</span>
                  <span><strong>Price</strong>{formatNaira(product.price)}</span>
                  <span><strong>Stock</strong>{product.stock} units</span>
                </div>
                {product.flagReason && <Badge tone="danger">Flagged: {product.flagReason}</Badge>}
                <div className="approval-actions">
                  <Button variant="primary" icon={<Check size={15} />} onClick={() => approveProduct(product)}>Approve</Button>
                  <Button variant="secondary" onClick={() => { setRejectTarget(product); setRejectReason(''); }}>Reject</Button>
                </div>
              </div>
            </Panel>
          )) : (
            <Panel><EmptyState title="No products waiting for approval" description="Vendor submissions arrive through BE-020, and approval decisions route to BE-025/BE-026 (see docs/BACKEND_EXPECTATIONS.md) once the backend is connected." /></Panel>
          )}
        </div>
      )}

      {view === 'categories' && (
        <section className="split-grid">
          <Panel title="Category tree" subtitle="Categories and subcategories shown across the marketplace">
            <div className="category-tree">
              {data.categories.length ? parents.map((parent) => {
                const children = data.categories.filter((c) => c.parentId === parent.id);
                return (
                  <div className="category-group" key={parent.id}>
                    <div className="category-row category-parent">
                      <div>
                        <strong>{parent.name}</strong>
                        <span className="muted mono">{parent.id}</span>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => toggleCategory(parent)}>{parent.active ? 'Visible' : 'Hidden'}</Button>
                    </div>
                    {children.map((child) => (
                      <div className="category-row category-child" key={child.id}>
                        <div>
                          <span>{child.name}</span>
                          <span className="muted mono">{child.id}</span>
                        </div>
                        <Button variant="ghost" size="sm" onClick={() => toggleCategory(child)}>{child.active ? 'Visible' : 'Hidden'}</Button>
                      </div>
                    ))}
                  </div>
                );
              }) : (
                <EmptyState title="No categories yet" description="Categories and subcategories load through BE-031 (see docs/BACKEND_EXPECTATIONS.md) once the backend is connected." />
              )}
            </div>
          </Panel>

          <Panel title="Create category or subcategory" subtitle="Parent optional for a top-level category">
            <form onSubmit={addCategory} className="stack-form">
              <Field label="Name" htmlFor="cat-name">
                <TextInput id="cat-name" value={categoryName} onChange={(e) => setCategoryName(e.target.value)} placeholder="e.g. Solar & energy" />
              </Field>
              <Field label="Parent category" htmlFor="cat-parent" hint="Leave blank to create a top-level category">
                <Select id="cat-parent" value={categoryParent} onChange={(e) => setCategoryParent(e.target.value)}>
                  <option value="">Top-level category</option>
                  {parents.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </Select>
              </Field>
              <Button type="submit" variant="primary" icon={<FolderPlus size={15} />} loading={Boolean(busyLabel)}>Create category</Button>
            </form>
            <div className="notice notice-info">Category changes are saved through BE-032/BE-033 (see docs/BACKEND_EXPECTATIONS.md) — nothing is stored until the backend is connected.</div>
          </Panel>
        </section>
      )}

      <Modal
        open={formOpen}
        title={editing ? `Edit ${editing.title}` : 'Add product'}
        subtitle={editing ? `${editing.id} · changes save through BE-023 once the backend is connected` : 'Admin-created product · saved through BE-022 once the backend is connected'}
        onClose={() => setFormOpen(false)}
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setFormOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="product-form" loading={Boolean(busyLabel)}>{editing ? 'Save changes' : 'Add product'}</Button>
          </>
        }
      >
        <form id="product-form" onSubmit={saveProduct} className="form-grid">
          <Field label="Product name" htmlFor="prod-title">
            <TextInput id="prod-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Product title" />
          </Field>
          <Field label="Vendor" htmlFor="prod-vendor">
            <Select id="prod-vendor" value={form.vendorId} onChange={(e) => setForm({ ...form, vendorId: e.target.value })}>
              {data.vendors.map((v) => <option key={v.id} value={v.id}>{v.name}{v.isChinese ? ' (China)' : ''}</option>)}
            </Select>
          </Field>
          <FormRow>
            <Field label="Category" htmlFor="prod-cat">
              <Select id="prod-cat" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {parents.map((p) => <option key={p.id} value={p.name}>{p.name}</option>)}
              </Select>
            </Field>
            <Field label="Subcategory" htmlFor="prod-sub">
              <TextInput id="prod-sub" value={form.subcategory} onChange={(e) => setForm({ ...form, subcategory: e.target.value })} placeholder="e.g. Power" />
            </Field>
          </FormRow>
          <FormRow>
            <Field label="Price (₦)" htmlFor="prod-price">
              <TextInput id="prod-price" type="number" min="0" inputMode="numeric" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="0" />
            </Field>
            <Field label="Stock" htmlFor="prod-stock">
              <TextInput id="prod-stock" type="number" min="0" inputMode="numeric" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} placeholder="0" />
            </Field>
          </FormRow>
          <Field label="Description" htmlFor="prod-desc">
            <TextArea id="prod-desc" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What the product is, condition and key details" />
          </Field>
          <div>
            <span className="field-label">Product images</span>
            <div className="image-row">
              {form.images.map((img, idx) => (
                <span className="image-tile image-tile-editable" key={`${img}-${idx}`}>
                  {img}
                  <button type="button" onClick={() => setForm({ ...form, images: form.images.filter((_, i) => i !== idx) })} aria-label={`Remove image ${img}`}>
                    <X size={12} />
                  </button>
                </span>
              ))}
              <button type="button" className="image-add" onClick={() => setForm({ ...form, images: [...form.images, `Image ${form.images.length + 1}`] })}>
                <ImagePlus size={14} /> Add image
              </button>
            </div>
            <span className="field-hint">Image slots are local placeholders; uploads route through BE-024 (see docs/BACKEND_EXPECTATIONS.md) once the backend is connected.</span>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(rejectTarget)}
        title="Reject product submission"
        subtitle={rejectTarget ? `${rejectTarget.id} · ${rejectTarget.title}` : ''}
        onClose={() => setRejectTarget(null)}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setRejectTarget(null)}>Cancel</Button>
            <Button variant="danger" onClick={rejectProduct} loading={Boolean(busyLabel)}>Reject product</Button>
          </>
        }
      >
        <Field label="Reason shown to vendor" htmlFor="reject-reason">
          <TextArea id="reject-reason" rows={3} value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="Explain what needs to change before resubmission" />
        </Field>
      </Modal>

      <ConfirmModal
        open={Boolean(removeTarget)}
        title="Remove product from sale?"
        description={removeTarget ? `${removeTarget.title} will be hidden from the marketplace and flagged as removed by admin review. Removal routes through BE-027 and is reversible via BE-028 once the backend is connected.` : ''}
        confirmLabel="Remove product"
        onConfirm={removeProduct}
        onClose={() => setRemoveTarget(null)}
      />
    </div>
  );
}

export function ProductCataloguePage() {
  return <ProductsView view="catalogue" />;
}

export function ProductApprovalsPage() {
  return <ProductsView view="approvals" />;
}

export function CategoriesPage() {
  return <ProductsView view="categories" />;
}
