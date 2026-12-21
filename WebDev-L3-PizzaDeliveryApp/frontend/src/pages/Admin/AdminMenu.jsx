import { useEffect, useMemo, useState } from 'react';
import api, { errMsg, rupees } from '../../services/api';
import Modal from '../../components/Modal';
import Spinner from '../../components/Spinner';

const CATEGORY_TINTS = ['band-ember', 'band-basil', 'band-gold', 'band-violet'];

const CATEGORIES_FALLBACK = ['Classics', 'Vegetarian', 'Spicy', 'Gourmet'];

const EditIcon = (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5Z" />
  </svg>
);

const DeleteIcon = (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
    <path d="M10 11v6M14 11v6" />
    <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
  </svg>
);

const IMAGE_CHOICES = [
  { label: 'Margherita', value: '/images/pizza-margherita.jpg' },
  { label: 'Farmhouse', value: '/images/pizza-farmhouse.jpg' },
  { label: 'Fire Garden', value: '/images/pizza-fire-garden.jpg' },
  { label: 'Pesto Paneer', value: '/images/pizza-pesto.jpg' },
  { label: 'Burst Supreme', value: '/images/pizza-supreme.jpg' },
  { label: 'Wood-Fired Hero', value: '/images/hero-pizza.jpg' },
];

const calcIngredientSum = (form, options) => {
  if (!options) return 0;
  const base = options.bases.find((b) => b._id === form.baseId)?.price || 0;
  const sauce = options.sauces.find((s) => s._id === form.sauceId)?.price || 0;
  const cheese = options.cheeses.find((c) => c._id === form.cheeseId)?.price || 0;
  const veg = (form.vegetableIds || []).reduce(
    (sum, id) => sum + (options.vegetables.find((v) => v._id === id)?.price || 0),
    0
  );
  return base + sauce + cheese + veg;
};

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(file);
  });
}

function PizzaEditorFields({
  idPrefix,
  form,
  setForm,
  options,
  categories,
  uploading,
  onUploadFile,
}) {
  const ingredientSum = calcIngredientSum(form, options);
  const categoryList = categories.length
    ? categories.map((c) => c.name)
    : ['Classics', 'Vegetarian', 'Spicy', 'Gourmet'];

  const toggleVeg = (id) => {
    setForm((prev) => ({
      ...prev,
      vegetableIds: prev.vegetableIds.includes(id)
        ? prev.vegetableIds.filter((v) => v !== id)
        : [...prev.vegetableIds, id],
    }));
  };

  return (
    <>
      <div className="form-two-col">
        <div className="field">
          <label htmlFor={`${idPrefix}-name`}>Pizza Name</label>
          <input
            id={`${idPrefix}-name`}
            type="text"
            placeholder="e.g. Truffle Margherita"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
        </div>
        <div className="field">
          <label htmlFor={`${idPrefix}-cat`}>Category</label>
          <select
            id={`${idPrefix}-cat`}
            className="menu-search"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
          >
            {categoryList.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="form-two-col">
        <div className="field">
          <label htmlFor={`${idPrefix}-price`}>
            Selling Price (₹) <small className="muted">(Ingredients total: {rupees(ingredientSum)})</small>
          </label>
          <input
            id={`${idPrefix}-price`}
            type="number"
            min="0"
            placeholder={`Auto (${ingredientSum}) or enter custom price`}
            value={form.customPrice}
            onChange={(e) => setForm({ ...form, customPrice: e.target.value })}
          />
        </div>

        <div className="field">
          <label htmlFor={`${idPrefix}-desc`}>Description</label>
          <input
            id={`${idPrefix}-desc`}
            type="text"
            placeholder="Short appetizing menu description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </div>
      </div>

      {/* Image Upload + URL + Quick Studio Gallery + Live Preview */}
      <div className="pizza-image-studio">
        <div className="pizza-img-preview-box">
          <img
            src={form.image || '/images/pizza-margherita.jpg'}
            alt={form.name || 'Pizza preview'}
            onError={(e) => {
              e.currentTarget.src = '/images/pizza-margherita.jpg';
            }}
          />
          <span className="preview-tag">Live Photo</span>
        </div>

        <div className="pizza-img-controls">
          <div className="form-two-col">
            <div className="field">
              <label htmlFor={`${idPrefix}-upload`}>Upload Image (PNG / JPG / WEBP)</label>
              <label className="file-upload-btn" htmlFor={`${idPrefix}-upload`}>
                <input
                  id={`${idPrefix}-upload`}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => onUploadFile(e, setForm)}
                  disabled={uploading}
                />
                <span>{uploading ? 'Uploading image…' : 'Choose Image File'}</span>
              </label>
            </div>
            <div className="field">
              <label htmlFor={`${idPrefix}-imgUrl`}>Or Paste Image URL</label>
              <input
                id={`${idPrefix}-imgUrl`}
                type="text"
                placeholder="/images/pizza-margherita.jpg or https://..."
                value={form.image}
                onChange={(e) => setForm({ ...form, image: e.target.value })}
              />
            </div>
          </div>

          <div className="studio-thumb-strip" role="group" aria-label="Preset pizza images">
            {IMAGE_CHOICES.map((img) => (
              <button
                key={img.value}
                type="button"
                className={`studio-thumb-btn ${form.image === img.value ? 'active' : ''}`}
                onClick={() => setForm({ ...form, image: img.value })}
                title={img.label}
              >
                <img src={img.value} alt={img.label} />
                <span>{img.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="form-three-col">
        <div className="field">
          <label htmlFor={`${idPrefix}-base`}>Base</label>
          <select
            id={`${idPrefix}-base`}
            className="menu-search"
            value={form.baseId}
            onChange={(e) => setForm({ ...form, baseId: e.target.value })}
          >
            {options.bases.map((b) => (
              <option key={b._id} value={b._id}>{b.name} ({rupees(b.price)})</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor={`${idPrefix}-sauce`}>Sauce</label>
          <select
            id={`${idPrefix}-sauce`}
            className="menu-search"
            value={form.sauceId}
            onChange={(e) => setForm({ ...form, sauceId: e.target.value })}
          >
            {options.sauces.map((s) => (
              <option key={s._id} value={s._id}>{s.name} ({rupees(s.price)})</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor={`${idPrefix}-cheese`}>Cheese</label>
          <select
            id={`${idPrefix}-cheese`}
            className="menu-search"
            value={form.cheeseId}
            onChange={(e) => setForm({ ...form, cheeseId: e.target.value })}
          >
            {options.cheeses.map((c) => (
              <option key={c._id} value={c._id}>{c.name} ({rupees(c.price)})</option>
            ))}
          </select>
        </div>
      </div>

      <div className="field">
        <label>Vegetables</label>
        <div className="crust-pills">
          {options.vegetables.map((v) => (
            <button
              key={v._id}
              type="button"
              className={`filter-chip ${form.vegetableIds.includes(v._id) ? 'active' : ''}`}
              onClick={() => toggleVeg(v._id)}
            >
              {v.name} ({rupees(v.price)})
            </button>
          ))}
        </div>
      </div>

      <label className="featured-toggle-row">
        <input
          type="checkbox"
          checked={Boolean(form.isFeatured)}
          onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
        />
        <span>Highlight as Chef&apos;s Pick on Dashboard &amp; Menu</span>
      </label>
    </>
  );
}

export default function AdminMenu() {
  const [pizzas, setPizzas] = useState(null);
  const [options, setOptions] = useState(null);
  const [categories, setCategories] = useState([]);
  const [catFilter, setCatFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState('grouped');
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [uploadingCreate, setUploadingCreate] = useState(false);
  const [uploadingEdit, setUploadingEdit] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editingPizza, setEditingPizza] = useState(null);
  const [editForm, setEditForm] = useState(null);

  const [form, setForm] = useState({
    name: '',
    description: '',
    category: 'Classics',
    image: '/images/pizza-margherita.jpg',
    customPrice: '',
    isFeatured: false,
    baseId: '',
    sauceId: '',
    cheeseId: '',
    vegetableIds: [],
  });

  const loadAll = async () => {
    try {
      const [pRes, oRes, cRes] = await Promise.all([
        api.get('/pizzas'),
        api.get('/pizzas/options'),
        api.get('/admin/categories'),
      ]);
      setPizzas(pRes.data.data);
      const opts = oRes.data.data;
      setOptions(opts);
      setCategories(cRes.data.data || []);
      setForm((f) => ({
        ...f,
        baseId: f.baseId || opts.bases[0]?._id || '',
        sauceId: f.sauceId || opts.sauces[0]?._id || '',
        cheeseId: f.cheeseId || opts.cheeses[0]?._id || '',
      }));
    } catch (err) {
      setError(errMsg(err));
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const uploadPizzaPhoto = async (e, setter, setUploadingFlag) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      setError('Image size must be under 3 MB.');
      return;
    }
    setError('');
    setUploadingFlag(true);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const { data } = await api.post('/admin/upload', { dataUrl, filename: file.name });
      setter((prev) => ({ ...prev, image: data.data.imageUrl }));
      setMsg('Pizza photo uploaded!');
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setUploadingFlag(false);
    }
  };

  const createPizza = async (e) => {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      await api.post('/admin/pizzas', form);
      setMsg(`Added "${form.name}" to the live menu!`);
      setForm((f) => ({
        ...f,
        name: '',
        description: '',
        customPrice: '',
        isFeatured: false,
        vegetableIds: [],
      }));
      loadAll();
    } catch (err) {
      setError(errMsg(err));
    }
  };

  const startEdit = (p) => {
    setError('');
    setMsg('');
    setEditingPizza(p);
    setEditForm({
      name: p.name || '',
      description: p.description || '',
      category: p.category || 'Classics',
      image: p.image || '/images/pizza-margherita.jpg',
      customPrice: p.customPrice ? String(p.customPrice) : '',
      isFeatured: Boolean(p.isFeatured),
      baseId: p.base?._id || options.bases[0]?._id || '',
      sauceId: p.sauce?._id || options.sauces[0]?._id || '',
      cheeseId: p.cheese?._id || options.cheeses[0]?._id || '',
      vegetableIds: (p.vegetables || []).map((v) => v._id),
    });
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    if (!editingPizza || !editForm) return;
    setError('');
    setMsg('');
    setSavingEdit(true);
    try {
      await api.patch(`/admin/pizzas/${editingPizza._id}`, editForm);
      setMsg(`Updated "${editForm.name}" successfully!`);
      setEditingPizza(null);
      setEditForm(null);
      loadAll();
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setSavingEdit(false);
    }
  };

  const removePizza = async (id, name) => {
    setError('');
    setMsg('');
    try {
      await api.delete(`/admin/pizzas/${id}`);
      setMsg(`Removed "${name}".`);
      setPizzas((list) => list.filter((p) => p._id !== id));
    } catch (err) {
      setError(errMsg(err));
    }
  };

  const categoryNames = useMemo(() => {
    const names = categories.map((c) => c.name);
    if (pizzas) {
      pizzas.forEach((p) => {
        const c = p.category || 'Classics';
        if (!names.includes(c)) names.push(c);
      });
    }
    return ['All', ...names];
  }, [categories, pizzas]);

  const filteredPizzas = useMemo(() => {
    if (!pizzas) return [];
    const q = search.trim().toLowerCase();
    return pizzas.filter((p) => {
      const cat = p.category || 'Classics';
      const matchCat = catFilter === 'All' || cat === catFilter;
      const matchQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        cat.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [pizzas, catFilter, search]);

  const groupedPizzas = useMemo(() => {
    const map = new Map();
    for (const p of filteredPizzas) {
      const cat = p.category || 'Classics';
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat).push(p);
    }
    return [...map.entries()];
  }, [filteredPizzas]);

  if (!pizzas || !options) return error ? <div className="alert error">{error}</div> : <Spinner label="Loading menu manager" />;

  return (
    <div className="page-stack">
      <section className="page-head">
        <div>
          <span className="section-kicker">MENU MANAGEMENT</span>
          <h1>Add, Edit &amp; Price Signature Pizzas</h1>
        </div>
      </section>

      {error && <div className="alert error" role="alert">{error}</div>}
      {msg && <div className="alert success" role="status">{msg}</div>}

      <form className="card admin-pizza-form" onSubmit={createPizza}>
        <div className="band-header">
          <div>
            <span className="section-kicker">NEW CREATION</span>
            <h2>Add New Pizza</h2>
          </div>
        </div>

        <PizzaEditorFields
          idPrefix="create"
          form={form}
          setForm={setForm}
          options={options}
          categories={categories}
          uploading={uploadingCreate}
          onUploadFile={(ev, setter) => uploadPizzaPhoto(ev, setter, setUploadingCreate)}
        />

        <div className="row" style={{ marginTop: '0.8rem' }}>
          <button type="submit" className="btn">Create Pizza →</button>
        </div>
      </form>

      <section className="menu-toolbar card">
        <input
          type="search"
          className="menu-search"
          placeholder="Search menu pizzas by name, category or description..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="crust-pills" role="group" aria-label="Filter pizzas by category">
          {categoryNames.map((c) => (
            <button
              key={c}
              type="button"
              className={`filter-chip ${catFilter === c ? 'active' : ''}`}
              onClick={() => setCatFilter(c)}
            >
              {c}
              {c !== 'All' && ` (${pizzas.filter((p) => (p.category || 'Classics') === c).length})`}
            </button>
          ))}
        </div>
        <div className="bento-filter-tabs">
          <button
            type="button"
            className={`bento-tab ${viewMode === 'grouped' ? 'active' : ''}`}
            onClick={() => setViewMode('grouped')}
          >
            Category Cards
          </button>
          <button
            type="button"
            className={`bento-tab ${viewMode === 'table' ? 'active' : ''}`}
            onClick={() => setViewMode('table')}
          >
            Full List Table ({filteredPizzas.length})
          </button>
        </div>
      </section>

      {filteredPizzas.length === 0 ? (
        <p className="empty">No pizzas match this category or search filter.</p>
      ) : viewMode === 'table' ? (
        <div className="table-wrap mobile-scroll-box">
          <table className="data mobile-cards">
            <thead>
              <tr>
                <th>Pizza</th>
                <th>Category</th>
                <th>Ingredients</th>
                <th>Price</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredPizzas.map((p) => (
                <tr key={p._id}>
                  <td data-label="Pizza">
                    <div className="row" style={{ justifyContent: 'flex-start', gap: '10px' }}>
                      <img src={p.image || '/images/pizza-margherita.jpg'} alt={p.name} className="top-pizza-thumb" />
                      <div>
                        <strong>{p.name}</strong>
                        {p.isFeatured && <span className="price-mode-tag">Chef&apos;s Pick</span>}
                      </div>
                    </div>
                  </td>
                  <td data-label="Category"><span className="crust-badge">{p.category}</span></td>
                  <td data-label="Ingredients" className="small muted">
                    {[p.base?.name, p.sauce?.name, p.cheese?.name, ...(p.vegetables || []).map((v) => v.name)]
                      .filter(Boolean)
                      .join(' · ')}
                  </td>
                  <td data-label="Price">
                    <div>
                      <strong>{rupees(p.price)}</strong>
                      <span className="price-mode-tag">{p.customPrice ? 'Custom' : 'Auto'}</span>
                    </div>
                  </td>
                  <td data-label="Status">{p.available ? 'Available' : <span className="badge">Out of stock</span>}</td>
                  <td data-label="" className="pizza-table-actions">
                    <button type="button" className="btn-action-edit" onClick={() => startEdit(p)}>
                      {EditIcon}<span>Edit</span>
                    </button>
                    <button type="button" className="btn-action-delete" onClick={() => removePizza(p._id, p.name)}>
                      {DeleteIcon}<span>Delete</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="category-bands-stack">
          {groupedPizzas.map(([catName, catPizzas], idx) => (
            <section className={`category-section-band ${CATEGORY_TINTS[idx % CATEGORY_TINTS.length]}`} key={catName}>
              <div className="band-header">
                <div>
                  <span className="section-kicker">CATEGORY</span>
                  <h2>{catName}</h2>
                </div>
                <span className="band-count">
                  {catPizzas.length} {catPizzas.length === 1 ? 'pizza' : 'pizzas'}
                </span>
              </div>

              <div className="grid grid-3-4 mobile-scroll-box">
                {catPizzas.map((p) => (
                  <article className="card pizza with-img" key={p._id}>
                    <div className="pizza-media">
                      <img src={p.image || '/images/pizza-margherita.jpg'} alt={p.name} />
                      <span className="crust-badge overlay">{p.category}</span>
                      {p.isFeatured && <span className="featured-ribbon">Chef&apos;s Pick</span>}
                    </div>
                    <div className="pizza-body">
                      <h3>{p.name}</h3>
                      <p className="muted small pizza-desc-clamp">{p.description}</p>
                      <div className="pizza-price-row">
                        <strong className="price">{rupees(p.price)}</strong>
                        <span className="price-mode-tag">{p.customPrice ? 'Custom' : 'Auto'}</span>
                      </div>
                      <div className="pizza-admin-actions">
                        <button type="button" className="btn-action-edit" onClick={() => startEdit(p)}>
                          {EditIcon}<span>Edit</span>
                        </button>
                        <button type="button" className="btn-action-delete" onClick={() => removePizza(p._id, p.name)}>
                          {DeleteIcon}<span>Delete</span>
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Edit Pizza Modal (Sticky Studio Sheet, Portaled to body & scroll-locked) */}
      <Modal
        open={Boolean(editingPizza && editForm)}
        labelledBy="edit-pizza-title"
        onClose={() => {
          if (savingEdit) return;
          setEditingPizza(null);
          setEditForm(null);
        }}
      >
        {editingPizza && editForm && (
          <form className="card modal-card-wide modal-studio-sheet" onSubmit={saveEdit}>
            <div className="modal-sticky-head">
              <div className="modal-head-pizza">
                <img
                  src={editForm.image || '/images/pizza-margherita.jpg'}
                  alt={editForm.name || editingPizza.name}
                  className="top-pizza-thumb"
                />
                <div>
                  <span className="section-kicker">EDIT MENU ITEM</span>
                  <h2 id="edit-pizza-title">{editForm.name || editingPizza.name}</h2>
                </div>
              </div>
              <div className="modal-head-right">
                <span className="crust-badge">
                  {rupees(
                    Number(editForm.customPrice) > 0
                      ? Number(editForm.customPrice)
                      : calcIngredientSum(editForm, options)
                  )}
                </span>
                <button
                  type="button"
                  className="modal-close-circle"
                  aria-label="Close edit modal"
                  onClick={() => {
                    setEditingPizza(null);
                    setEditForm(null);
                  }}
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="modal-scroll-body">
              <PizzaEditorFields
                idPrefix="edit"
                form={editForm}
                setForm={setEditForm}
                options={options}
                categories={categories}
                uploading={uploadingEdit}
                onUploadFile={(ev, setter) => uploadPizzaPhoto(ev, setter, setUploadingEdit)}
              />
            </div>

            <div className="modal-sticky-foot">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setEditingPizza(null);
                  setEditForm(null);
                }}
              >
                Cancel
              </button>
              <button type="submit" className="btn" disabled={savingEdit || uploadingEdit}>
                {savingEdit ? 'Saving…' : 'Save Changes →'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
