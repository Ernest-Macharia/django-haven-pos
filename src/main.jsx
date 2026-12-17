import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { create } from 'zustand';
import './style.css';

const items = [
  { id: 1, name: 'Grilled salmon bowl', category: 'Food', price: 1850, desc: 'Herb rice · seasonal greens', icon: '🐟', color: 'peach', tag: 'Popular' },
  { id: 2, name: 'Garden breakfast', category: 'Food', price: 1250, desc: 'Eggs · toast · avocado', icon: '🍳', color: 'sage', tag: '' },
  { id: 3, name: 'Classic beef burger', category: 'Food', price: 1450, desc: 'Aged cheddar · fries', icon: '🍔', color: 'yellow', tag: '' },
  { id: 4, name: 'Penne primavera', category: 'Food', price: 1350, desc: 'Tomato · basil · parmesan', icon: '🍝', color: 'lilac', tag: '' },
  { id: 5, name: 'Club sandwich', category: 'Food', price: 1100, desc: 'Chicken · egg · crisp fries', icon: '🥪', color: 'blue', tag: '' },
  { id: 6, name: 'Seasonal fruit plate', category: 'Food', price: 750, desc: 'Freshly cut · local produce', icon: '🍊', color: 'peach', tag: '' },
  { id: 7, name: 'Fresh mango juice', category: 'Beverages', price: 450, desc: 'Pressed to order · 300ml', icon: '🥭', color: 'yellow', tag: '' },
  { id: 8, name: 'House lemonade', category: 'Beverages', price: 400, desc: 'Mint · fresh lemon', icon: '🍋', color: 'sage', tag: '' },
  { id: 9, name: 'Iced cappuccino', category: 'Beverages', price: 500, desc: 'Double shot · oat milk', icon: '☕', color: 'lilac', tag: '' },
  { id: 10, name: 'Sparkling water', category: 'Beverages', price: 300, desc: 'Still or sparkling · 500ml', icon: '🫧', color: 'blue', tag: '' },
];
const foodPhotoOptions = [
  { value: 'ugali', label: 'Ugali' },
  { value: 'nyama', label: 'Nyama' },
  { value: 'sukuma-wiki', label: 'Sukuma Wiki' },
  { value: 'githeri', label: 'Githeri' },
  { value: 'chapati', label: 'Chapati' },
  { value: 'pilau', label: 'Pilau' },
  { value: 'kachumbari', label: 'Kachumbari' },
  { value: 'matumbo', label: 'Matumbo' },
  { value: 'matoke', label: 'Matoke' },
  { value: 'samosa', label: 'Samosa' },
  { value: 'mandazi', label: 'Mandazi' },
  { value: 'beans', label: 'Beans' },
  { value: 'greens', label: 'Greens' },
  { value: 'cabbage', label: 'Cabbage' },
  { value: 'sausage', label: 'Sausage' },
  { value: 'samaki', label: 'Samaki' },
  { value: 'mbaazi', label: 'Mbaazi' },
  { value: 'ndegu', label: 'Ndegu' },
  { value: 'minji', label: 'Minji' },
  { value: 'bread', label: 'Bread' },
  { value: 'chips', label: 'Chips' },
  { value: 'eggs', label: 'Eggs' },
  { value: 'pancake', label: 'Pancake' },
  { value: 'chicken', label: 'Chicken' },
];
const drinkPhotoOptions = [
  { value: 'tea', label: 'Tea' },
  { value: 'water', label: 'Water' },
  { value: 'juice', label: 'Juice' },
  { value: 'soda', label: 'Soda' },
  { value: 'coffee', label: 'Coffee' },
  { value: 'strong-tea', label: 'Strong Tea' },
];
const menuPhotoSlugs = new Set([...foodPhotoOptions, ...drinkPhotoOptions].map((photo) => photo.value));
const legacyDrinkPhotoSlugs = new Set(['mango-smoothie', 'orange-juice', 'passion-juice', 'pineapple-juice', 'watermelon-juice', 'lemonade', 'coconut-water', 'cappuccino', 'chai', 'strawberry-milkshake', 'cola', 'bottled-water', 'fruit-mocktail', 'avocado-shake', 'hot-chocolate']);
const productPhotoPath = (slug) => slug ? `${import.meta.env.DEV ? '' : '/static'}/images/${menuPhotoSlugs.has(slug) ? 'kenyan-menu' : legacyDrinkPhotoSlugs.has(slug) ? 'kenyan-drinks' : 'kenyan-food'}/${slug}.jpg` : '';
const productPhoto = (product) => {
  if (product.photo) return productPhotoPath(product.photo);
  const name = product.name.toLowerCase();
  const matches = [
    [/strong\s*tea/, 'strong-tea'], [/nyama/, 'nyama'], [/sukuma/, 'sukuma-wiki'], [/githeri/, 'githeri'],
    [/chapati|chapo/, 'chapati'], [/pilau|biryani/, 'pilau'], [/kachumbari/, 'kachumbari'], [/matumbo|tripe/, 'matumbo'],
    [/matoke|matooke/, 'matoke'], [/samosa/, 'samosa'], [/mandazi|mahamri/, 'mandazi'], [/ndegu|ndengu/, 'ndegu'],
    [/mbaazi/, 'mbaazi'], [/minji|peas/, 'minji'], [/beans?/, 'beans'], [/greens|spinach|kale/, 'greens'],
    [/cabbage/, 'cabbage'], [/sausage|mutura/, 'sausage'], [/samaki|tilapia|fish/, 'samaki'], [/bread|toast/, 'bread'],
    [/chips|fries/, 'chips'], [/egg|omelette|omelet/, 'eggs'], [/pancake/, 'pancake'], [/chicken/, 'chicken'],
    [/ugali/, 'ugali'], [/tea|chai/, 'tea'], [/water/, 'water'], [/juice|smoothie/, 'juice'], [/soda|cola|coke|pepsi/, 'soda'], [/coffee|cappuccino|espresso/, 'coffee'],
  ];
  const match = matches.find(([pattern]) => pattern.test(name));
  if (match) return productPhotoPath(match[1]);
  return '';
};
function FoodPhotoSelect({ value, onChange }) {
  return <label>Product photo<select value={value || ''} onChange={onChange}><option value="">Auto-match by item name</option><optgroup label="Food">{foodPhotoOptions.map((photo) => <option key={photo.value} value={photo.value}>{photo.label}</option>)}</optgroup><optgroup label="Beverages">{drinkPhotoOptions.map((photo) => <option key={photo.value} value={photo.value}>{photo.label}</option>)}</optgroup></select></label>;
}
const staffPermissions = [
  ['manage_catalog', 'Add and edit food/beverage items'], ['delete_products', 'Delete catalog items'],
  ['adjust_stock', 'Adjust stock and view stock history'], ['resolve_sales', 'Approve voids and refunds'],
  ['manage_settings', 'Change hotel settings'], ['manage_staff', 'Manage staff accounts'], ['manage_shift', 'Open or close the register'],
  ['view_all_sales', 'View all staff sales'],
];
const readProducts = () => {
  try {
    const saved = JSON.parse(localStorage.getItem('haven-products'));
    return Array.isArray(saved) && saved.length ? saved : items.map((x) => ({ ...x, stock: ['Food', 'Beverages'].includes(x.category) ? 20 : null }));
  } catch { return items.map((x) => ({ ...x, stock: ['Food', 'Beverages'].includes(x.category) ? 20 : null })); }
};

const useCart = create((set) => ({
  cart: [],
  add: (item) => set((s) => ({ cart: s.cart.some((x) => x.id === item.id) ? s.cart.map((x) => x.id === item.id ? { ...x, qty: x.qty + 1 } : x) : [...s.cart, { ...item, qty: 1 }] })),
  change: (id, delta) => set((s) => ({ cart: s.cart.map((x) => x.id === id ? { ...x, qty: x.qty + delta } : x).filter((x) => x.qty > 0) })),
  remove: (id) => set((s) => ({ cart: s.cart.filter((item) => item.id !== id) })),
  syncCatalog: (products) => set((s) => ({ cart: s.cart.flatMap((line) => { const current = products.find((item) => item.id === line.id); return current ? [{ ...current, qty: line.qty }] : []; }) })),
  clear: () => set({ cart: [] }),
}));

const money = (n, currency = readSettings().currency) => `${currency} ${Number(n).toLocaleString('en-KE')}`;
const readSales = () => { try { return JSON.parse(localStorage.getItem('haven-sales') || '[]'); } catch { return []; } };
const parseStored = (key, fallback) => { try { const value = localStorage.getItem(key); return value ? JSON.parse(value) : fallback; } catch { return fallback; } };
const saveSales = (sales) => localStorage.setItem('haven-sales', JSON.stringify(sales));
const saveProducts = (products) => localStorage.setItem('haven-products', JSON.stringify(products));
const formatElapsed = (seconds) => {
  const safe = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const remainingSeconds = safe % 60;
  return [hours, minutes, remainingSeconds].map((part) => String(part).padStart(2, '0')).join(':');
};
const apiRequest = async (path, method = 'GET', payload) => {
  const csrfCookie = document.cookie.split('; ').find((cookie) => cookie.startsWith('csrftoken='))?.split('=').slice(1).join('=');
  const headers = payload ? { 'Content-Type': 'application/json', ...(csrfCookie ? { 'X-CSRFToken': decodeURIComponent(csrfCookie) } : {}) } : undefined;
  const response = await fetch(path, { method, credentials: 'same-origin', cache: 'no-store', headers, body: payload ? JSON.stringify(payload) : undefined });
  let data;
  try { data = await response.json(); }
  catch {
    if (response.status >= 500) throw new Error(`Server error (${response.status}). Check the Django Haven POS service logs in Render.`);
    if (response.status === 403) throw new Error('This request was blocked. Refresh the page and sign in again.');
    throw new Error(`The server returned an unexpected response (HTTP ${response.status}).`);
  }
  if (!response.ok) throw new Error(data.error || 'The server could not complete that request.');
  return data;
};

function AuthScreen({ needsSetup, onAuthenticated }) {
  const [registering, setRegistering] = useState(needsSetup);
  const [form, setForm] = useState({ hotelName: '', location: '', name: '', hotelCode: '', username: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (event) => {
    event.preventDefault(); setError(''); setBusy(true);
    try {
      const data = await apiRequest(registering ? '/api/auth/register-hotel' : '/api/auth/login', 'POST', form);
      onAuthenticated(data.user, registering ? data.hotelCode : null);
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  };
  return <main className="auth-page"><form className="auth-card" onSubmit={submit}><div className="brand-mark auth-mark">h</div><div className="eyebrow">DJANGO HAVEN POS</div><h1>{registering ? 'Register your hotel' : 'Welcome back'}</h1><p>{registering ? 'Register the hotel and create its first administrator account.' : 'Sign in with your staff username and password.'}</p>{registering ? <><label>Hotel name<input autoComplete="organization" required maxLength={160} value={form.hotelName} onChange={(e) => setForm({ ...form, hotelName: e.target.value })} placeholder="Your hotel name"/></label><label>Location<input autoComplete="street-address" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Town or city"/></label><label>Administrator name<input autoComplete="name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Full name"/></label></> : null}<label>Username<input autoComplete="username" required value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} placeholder={registering ? 'Administrator username' : 'Staff username'}/></label><label>Password<input autoComplete={registering ? 'new-password' : 'current-password'} type="password" minLength={registering ? 8 : undefined} required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder={registering ? 'At least 8 characters' : 'Your password'}/></label>{error && <div className="auth-error" role="alert">{error}</div>}<button className="charge-btn" disabled={busy}>{busy ? 'Please wait…' : registering ? 'Create hotel administrator' : 'Sign in'} <span>→</span></button>{!needsSetup && <button type="button" className="text-button" onClick={() => { setRegistering(!registering); setError(''); }}>{registering ? 'Already have an account? Sign in' : 'Register a new hotel'}</button>}<small>{registering ? 'The first account is the hotel administrator. Staff accounts must be created by an administrator.' : 'Ask your hotel administrator for your staff username and password.'}</small></form></main>;
}
function PageControls({ page, pageCount, total, onPageChange }) {
  if (pageCount <= 1) return null;
  return <nav className="page-controls" aria-label="Product pages"><span>Page {page} of {pageCount} · {total} items</span><div><button type="button" onClick={() => onPageChange(page - 1)} disabled={page <= 1}>Previous</button><button type="button" onClick={() => onPageChange(page + 1)} disabled={page >= pageCount}>Next</button></div></nav>;
}
const defaultSettings = { name: 'The Haven Hotel', location: 'Nairobi, Kenya', taxRate: 0, taxEnabled: false, currency: 'KSh', businessPin: '', address: '', phone: '', receiptFooter: 'Thank you for choosing us.' };
const readSettings = () => { try { return { ...defaultSettings, ...JSON.parse(localStorage.getItem('haven-settings') || '{}') }; } catch { return defaultSettings; } };
const readTeam = () => { try { const saved = JSON.parse(localStorage.getItem('haven-team') || 'null'); return Array.isArray(saved) && saved.length ? saved : [{ id: 1, name: 'James Mwangi', role: 'Administrator', active: true }]; } catch { return [{ id: 1, name: 'James Mwangi', role: 'Administrator', active: true }]; } };

function App() {
  const [category, setCategory] = useState('All items');
  const [query, setQuery] = useState('');
  const [catalogPage, setCatalogPage] = useState(1);
  const [inventoryPage, setInventoryPage] = useState(1);
  const [page, setPage] = useState('Point of sale');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [payment, setPayment] = useState('');
  const [sales, setSales] = useState(readSales);
  const [products, setProducts] = useState(readProducts);
  const [settings, setSettings] = useState(readSettings);
  const [team, setTeam] = useState(readTeam);
  const [shift, setShift] = useState(() => { try { return JSON.parse(localStorage.getItem('haven-shift')) || { open: false, startedAt: null }; } catch { return { open: false, startedAt: null }; } });
  const [shiftClockNow, setShiftClockNow] = useState(Date.now());
  const [newStaffOpen, setNewStaffOpen] = useState(false);
  const [newStaff, setNewStaff] = useState({ name: '', username: '', password: '', role: 'Cashier' });
  const [serverReady, setServerReady] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [auth, setAuth] = useState({ authenticated: false, user: null });
  const [needsSetup, setNeedsSetup] = useState(false);
  const [authError, setAuthError] = useState('');
  const [workspaceError, setWorkspaceError] = useState('');
  const [newItemOpen, setNewItemOpen] = useState(false);
  const [newItem, setNewItem] = useState({ name: '', category: 'Food', price: '', stock: '20', taxRate: '', photo: '' });
  const [editItemId, setEditItemId] = useState(null);
  const [editItem, setEditItem] = useState({ name: '', desc: '', price: '' });
  const [salesSearch, setSalesSearch] = useState('');
  const [salesPayment, setSalesPayment] = useState('All payments');
  const [salesPeriod, setSalesPeriod] = useState('All time');
  const [receipt, setReceipt] = useState(null);
  const [stockAdjustment, setStockAdjustment] = useState(null);
  const [stockMovements, setStockMovements] = useState([]);
  const [saleResolution, setSaleResolution] = useState(null);
  const [productToDelete, setProductToDelete] = useState(null);
  const [notice, setNotice] = useState('');
  const [supportOpen, setSupportOpen] = useState(false);
  const { cart, add, change, remove, clear, syncCatalog } = useCart();
  const subtotal = cart.reduce((sum, x) => sum + x.price * x.qty, 0);
  const tax = settings.taxEnabled ? cart.reduce((sum, line) => sum + Math.round(line.price * line.qty * Number(line.taxRate ?? settings.taxRate ?? 0) / 100), 0) : 0;
  const total = subtotal + tax;
  const count = cart.reduce((sum, x) => sum + x.qty, 0);
  const currentStaff = auth.user || { name: 'Staff member', role: 'Cashier' };
  const shiftStartedAt = shift.startedAt ? new Date(shift.startedAt) : null;
  const shiftElapsed = shift.open && shiftStartedAt ? (shiftClockNow - shiftStartedAt.getTime()) / 1000 : 0;
  const hasPermission = (permission) => currentStaff.isAdmin || (currentStaff.permissions || []).includes(permission);
  const canManage = hasPermission('manage_staff');
  const canManageCatalog = hasPermission('manage_catalog');
  const canDeleteProducts = hasPermission('delete_products');
  const canManageSettings = hasPermission('manage_settings');
  const canResolveSales = hasPermission('resolve_sales');
  const canAdjustStock = hasPermission('adjust_stock');
  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(''), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    if (!shift.open) return undefined;
    setShiftClockNow(Date.now());
    const timer = window.setInterval(() => setShiftClockNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [shift.open, shift.startedAt]);
  useEffect(() => {
    if ((page === 'Team' && !canManage) || (page === 'Settings' && !canManageSettings)) setPage('Point of sale');
  }, [page, canManage, canManageSettings]);
  const receiptHotel = receipt?.hotel || settings;
  const receiptStaff = receipt?.staff || currentStaff.name;
  const filtered = useMemo(() => products.filter((x) => (category === 'All items' || x.category === category) && `${x.name} ${x.desc}`.toLowerCase().includes(query.toLowerCase())), [category, query, products]);
  const catalogPageCount = Math.max(1, Math.ceil(filtered.length / 12));
  const inventoryPageCount = Math.max(1, Math.ceil(products.length / 12));
  const visibleCatalogProducts = filtered.slice((catalogPage - 1) * 12, catalogPage * 12);
  const visibleInventoryProducts = products.slice((inventoryPage - 1) * 12, inventoryPage * 12);
  const catalogFirstItem = filtered.length ? (catalogPage - 1) * 12 + 1 : 0;
  const catalogLastItem = Math.min(catalogPage * 12, filtered.length);
  const inventoryFirstItem = products.length ? (inventoryPage - 1) * 12 + 1 : 0;
  const inventoryLastItem = Math.min(inventoryPage * 12, products.length);
  useEffect(() => setCatalogPage((pageNumber) => Math.min(pageNumber, catalogPageCount)), [catalogPageCount]);
  useEffect(() => setInventoryPage((pageNumber) => Math.min(pageNumber, inventoryPageCount)), [inventoryPageCount]);
  const filteredSales = useMemo(() => sales.filter((sale) => {
    const search = `${sale.id} ${sale.staff} ${sale.payment} ${sale.items.map((item) => item.name).join(' ')}`.toLowerCase();
    const now = new Date();
    const saleDate = new Date(sale.date);
    const withinPeriod = salesPeriod === 'All time' || (salesPeriod === 'Today' ? saleDate.toDateString() === now.toDateString() : now.getTime() - saleDate.getTime() <= 7 * 24 * 60 * 60 * 1000);
    return (salesPayment === 'All payments' || sale.payment === salesPayment) && withinPeriod && search.includes(salesSearch.toLowerCase());
  }), [sales, salesPayment, salesPeriod, salesSearch]);

  useEffect(() => {
    apiRequest('/api/auth/status').then((data) => {
      setNeedsSetup(data.needsSetup); setAuth({ authenticated: data.authenticated, user: data.user }); setAuthChecked(true);
    }).catch(() => { setAuthError('The Django server is not connected. Start the app with npm run dev.'); setAuthChecked(true); });
  }, []);

  useEffect(() => {
    if (!auth.authenticated) return undefined;
    const refreshPermissions = () => apiRequest('/api/auth/status').then((data) => {
      if (data.authenticated && data.user) setAuth((current) => ({ ...current, user: data.user }));
    }).catch(() => {});
    const timer = window.setInterval(refreshPermissions, 15000);
    window.addEventListener('focus', refreshPermissions);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', refreshPermissions); };
  }, [auth.authenticated]);

  useEffect(() => {
    if (!auth.authenticated) return;
    if (auth.user?.hotelCode !== 'HAVEN-LEGACY') {
      apiRequest('/api/bootstrap').then((data) => {
        setProducts(data.products); setSales(data.sales); setStockMovements(data.stockMovements || []); setSettings(data.settings); setTeam(data.team); setShift(data.shift);
        setWorkspaceError(''); setServerReady(true);
      }).catch((error) => setWorkspaceError(error.message || 'Could not load hotel data.'));
      return;
    }
    const savedProducts = localStorage.getItem('haven-products');
    const savedSettings = localStorage.getItem('haven-settings');
    const savedTeam = localStorage.getItem('haven-team');
    const savedShift = localStorage.getItem('haven-shift');
    const snapshot = {
      sales: readSales(),
      products: savedProducts ? parseStored('haven-products', []) : [],
      settings: savedSettings ? readSettings() : null,
      team: savedTeam ? readTeam() : [],
      shift: savedShift ? parseStored('haven-shift', null) : null,
    };
    apiRequest('/api/migrate', 'POST', snapshot).then((data) => {
      setProducts(data.products); setSales(data.sales); setStockMovements(data.stockMovements || []); setSettings(data.settings); localStorage.setItem('haven-settings', JSON.stringify(data.settings)); setTeam(data.team); setShift(data.shift);
      if ((!data.currentUser?.isAdmin && !data.currentUser?.permissions?.includes('manage_staff') && page === 'Team') || (!data.currentUser?.isAdmin && !data.currentUser?.permissions?.includes('manage_settings') && page === 'Settings')) setPage('Point of sale');
      setWorkspaceError('');
      setServerReady(true);
    }).catch((error) => setWorkspaceError(error.message || 'Could not load hotel data.'));
  }, [auth.authenticated]);

  useEffect(() => {
    if (!serverReady) return undefined;
    let active = true;
    const refreshCatalog = async () => {
      try {
        const data = await apiRequest('/api/products/list');
        if (!active) return;
        if (canAdjustStock) { const audit = await apiRequest('/api/stock-movements'); if (active) setStockMovements(audit.stockMovements); }
        const next = data.products;
        if (JSON.stringify(next) !== JSON.stringify(products)) {
          const removed = products.filter((item) => !next.some((p) => p.id === item.id));
          setProducts(next); syncCatalog(next);
          if (removed.length) setNotice(`${removed.map((item) => item.name).join(', ')} removed from the catalog.`);
        }
      } catch { /* Keep the current catalog during a temporary connection interruption. */ }
    };
    const onFocus = () => refreshCatalog();
    const timer = window.setInterval(refreshCatalog, 15000);
    window.addEventListener('focus', onFocus);
    return () => { active = false; window.clearInterval(timer); window.removeEventListener('focus', onFocus); };
  }, [serverReady, products, syncCatalog, canAdjustStock]);

  useEffect(() => {
    if (serverReady && canAdjustStock) {
      apiRequest('/api/stock-movements').then((data) => setStockMovements(data.stockMovements)).catch(() => {});
    }
  }, [serverReady, canAdjustStock]);

  const checkout = async () => {
    if (!cart.length) return;
    const unavailable = cart.find((line) => {
      const product = products.find((x) => x.id === line.id);
      return product && product.stock !== null && product.stock < line.qty;
    });
    if (unavailable) { setNotice(`Not enough stock for ${unavailable.name}. Update inventory to continue.`); return; }
    if (!shift.open) { setNotice('Start your shift before completing a sale.'); return; }
    if (serverReady) {
      try {
        const result = await apiRequest('/api/sales', 'POST', { items: cart.map((x) => ({ id: x.id, qty: x.qty })), payment, staff: currentStaff.name });
        setProducts(result.products); setSales(result.sales); setReceipt(result.sale); setPayment(''); clear(); return;
      } catch (error) { setNotice(error.message); return; }
    }
    const sale = { id: `HV-${String(Date.now()).slice(-6)}`, items: cart.map((x) => ({ ...x })), subtotal, tax, taxRate: Number(settings.taxRate || 0), total, payment, staff: currentStaff.name, hotel: { name: settings.name, location: settings.location, currency: settings.currency }, date: new Date().toISOString() };
    const next = [sale, ...readSales()];
    saveSales(next);
    const updatedProducts = products.map((product) => {
      const sold = cart.find((line) => line.id === product.id);
      return sold && product.stock !== null ? { ...product, stock: Math.max(0, product.stock - sold.qty) } : product;
    });
    saveProducts(updatedProducts); setProducts(updatedProducts);
    setSales(next); setReceipt(sale); setPayment(''); clear();
  };
  const updateStock = async (id, delta, reason) => {
    if (serverReady) {
      try { const result = await apiRequest(`/api/products/${id}/stock`, 'PATCH', { delta, reason }); setProducts(products.map((x) => x.id === id ? result.product : x)); const movements = await apiRequest('/api/stock-movements'); setStockMovements(movements.stockMovements); setStockAdjustment(null); return; }
      catch (error) { setNotice(error.message); return; }
    }
    const next = products.map((x) => x.id === id ? { ...x, stock: Math.max(0, (x.stock || 0) + delta) } : x);
    setProducts(next); saveProducts(next);
  };
  const createItem = async (event) => {
    event.preventDefault();
    if (!newItem.name.trim() || Number(newItem.price) <= 0) return;
    const categoryColors = { Food: 'peach', Beverages: 'sage' };
    const item = { id: Date.now(), name: newItem.name.trim(), desc: 'Hotel item', category: newItem.category, price: Number(newItem.price), stock: Number(newItem.stock), icon: newItem.category === 'Food' ? '🍽️' : '🥤', color: categoryColors[newItem.category], tag: '', taxRate: newItem.taxRate === '' ? null : Number(newItem.taxRate), photo: newItem.photo };
    try {
      const saved = serverReady ? (await apiRequest('/api/products', 'POST', item)).product : item;
      const next = [...products, saved]; setProducts(next); if (!serverReady) saveProducts(next);
      setNewItem({ name: '', category: 'Food', price: '', stock: '20', taxRate: '', photo: '' }); setNewItemOpen(false); setNotice('Item added to the catalog.');
    } catch (error) { setNotice(error.message); }
  };
  const beginEditProduct = (product) => {
    setEditItemId(product.id); setEditItem({ name: product.name, desc: product.desc || '', price: String(product.price), taxRate: product.taxRate == null ? '' : String(product.taxRate), photo: product.photo || '' }); setNewItemOpen(false);
  };
  const saveProduct = async (event) => {
    event.preventDefault();
    try {
      const result = await apiRequest(`/api/products/${editItemId}`, 'PATCH', { name: editItem.name, desc: editItem.desc, price: Number(editItem.price), taxRate: editItem.taxRate === '' ? null : Number(editItem.taxRate), photo: editItem.photo });
      setProducts(products.map((product) => product.id === editItemId ? result.product : product)); setEditItemId(null); setNotice('Catalog item updated.');
    } catch (error) { setNotice(error.message); }
  };
  const deleteProduct = async () => {
    if (!productToDelete) return;
    try {
      await apiRequest(`/api/products/${productToDelete.id}/delete`, 'DELETE', {});
      const next = products.filter((item) => item.id !== productToDelete.id);
      setProducts(next); syncCatalog(next); setProductToDelete(null); setNotice(`${productToDelete.name} removed from the catalog.`);
    } catch (error) { setNotice(error.message); }
  };
  const resolveSale = async (event) => {
    event.preventDefault();
    try {
      const result = await apiRequest(`/api/sales/${saleResolution.sale.id}/resolve`, 'POST', { action: saleResolution.action, reason: saleResolution.reason, restock: saleResolution.restock });
      setSales((current) => current.map((item) => item.id === result.sale.id ? result.sale : item));
      setProducts(result.products); setStockMovements(result.stockMovements); setSaleResolution(null); setNotice(`Sale ${result.sale.id} marked ${result.sale.status.toLowerCase()}.`);
    } catch (error) { setNotice(error.message); }
  };
  const saveHotelSettings = async (event) => {
    event.preventDefault();
    const next = { ...settings, taxRate: Math.max(0, Math.min(100, Number(settings.taxRate) || 0)) };
    try {
      const saved = serverReady ? (await apiRequest('/api/settings', 'PUT', next)).settings : next;
      setSettings(saved); localStorage.setItem('haven-settings', JSON.stringify(saved)); setNotice('Hotel settings saved.');
    } catch (error) { setNotice(error.message); }
  };
  const startShift = async () => {
    if (shift.open) return;
    try {
      const saved = serverReady ? (await apiRequest('/api/shift', 'PUT', { open: true })).shift : { open: true, startedAt: new Date().toISOString(), closedAt: null };
      setShift(saved); localStorage.setItem('haven-shift', JSON.stringify(saved));
      setNotice('Shift started. You can now take sales.');
    } catch (error) { setNotice(error.message); }
  };
  const createStaff = async (event) => {
    event.preventDefault();
    if (!newStaff.name.trim()) return;
    const person = { name: newStaff.name.trim(), username: newStaff.username.trim(), password: newStaff.password, role: newStaff.role };
    try {
      const saved = serverReady ? (await apiRequest('/api/staff', 'POST', person)).person : person;
      const next = [...team, saved]; setTeam(next); if (!serverReady) localStorage.setItem('haven-team', JSON.stringify(next));
      setNewStaff({ name: '', username: '', password: '', role: 'Cashier' }); setNewStaffOpen(false); setNotice('Staff member added.');
    } catch (error) { setNotice(error.message); }
  };
  const toggleStaff = async (id) => {
    const person = team.find((x) => x.id === id);
    if (person?.active && team.filter((x) => x.active).length === 1) { setNotice('Keep at least one staff profile active.'); return; }
    const changed = { ...person, active: !person.active };
    try {
      const saved = serverReady ? (await apiRequest(`/api/staff/${id}`, 'PATCH', { active: changed.active })).person : changed;
      const next = team.map((entry) => entry.id === id ? saved : entry);
      setTeam(next); if (!serverReady) localStorage.setItem('haven-team', JSON.stringify(next));
      if (id === currentStaff.id && !saved.active) { await logoutUser(); setNotice('Your staff account was deactivated and signed out.'); }
    } catch (error) { setNotice(error.message); }
  };
  const updateStaffPermissions = async (person, permission) => {
    const permissions = person.permissions || [];
    const nextPermissions = permissions.includes(permission) ? permissions.filter((item) => item !== permission) : [...permissions, permission];
    try {
      const result = await apiRequest(`/api/staff/${person.id}`, 'PATCH', { permissions: nextPermissions });
      setTeam((current) => current.map((item) => item.id === person.id ? result.person : item));
      setNotice(`Permissions updated for ${person.name}.`);
    } catch (error) { setNotice(error.message); }
  };
  const printReceipt = () => {
    if (!receipt) return;
    const previousTitle = document.title;
    const safeReference = String(receipt.id).replace(/[^a-zA-Z0-9_-]/g, '-');
    document.title = safeReference;
    let restoreTimer;
    const restoreTitle = () => {
      document.title = previousTitle;
      window.clearTimeout(restoreTimer);
      window.removeEventListener('afterprint', restoreTitle);
    };
    window.addEventListener('afterprint', restoreTitle, { once: true });
    window.print();
    restoreTimer = window.setTimeout(restoreTitle, 60000);
  };
  const nav = ['Overview', 'Point of sale', 'Sales', 'Inventory', ...(canManage ? ['Team'] : [])];
  const toggleSidebar = () => {
    if (window.matchMedia('(max-width: 790px)').matches) setSidebarOpen((open) => !open);
    else setSidebarCollapsed((collapsed) => !collapsed);
  };
  const navigateTo = (destination) => {
    setPage(destination);
    setSidebarOpen(false);
  };
  useEffect(() => {
    if (!sidebarOpen) return undefined;
    const closeOnEscape = (event) => { if (event.key === 'Escape') setSidebarOpen(false); };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [sidebarOpen]);
  const logoutUser = async () => {
    try { await apiRequest('/api/auth/logout', 'POST', {}); } catch { /* A server logout failure still clears this browser session view. */ }
    setAuth({ authenticated: false, user: null }); setServerReady(false);
  };

  if (!authChecked) return <main className="auth-page"><div className="auth-loading">Connecting to hotel server…</div></main>;
  if (authError) return <main className="auth-page"><div className="auth-card"><div className="brand-mark auth-mark">h</div><h1>Server unavailable</h1><p>{authError}</p></div></main>;
  if (!auth.authenticated) return <AuthScreen needsSetup={needsSetup} onAuthenticated={(user, newHotelCode) => { setNeedsSetup(false); setAuth({ authenticated: true, user }); if (newHotelCode) { setPage('Settings'); setNotice(`Hotel registered. Staff sign in with the username and password assigned by the administrator.`); } }} />;
  if (!serverReady && workspaceError) return <main className="auth-page"><div className="auth-card"><div className="brand-mark auth-mark">h</div><h1>Workspace unavailable</h1><p>{workspaceError}</p><button className="primary-small" onClick={() => window.location.reload()}>Try again <span>↻</span></button></div></main>;
  if (!serverReady) return <main className="auth-page"><div className="auth-loading">Loading hotel workspace…</div></main>;

  return <div className={`app-shell ${sidebarCollapsed ? 'sidebar-collapsed' : ''} ${sidebarOpen ? 'sidebar-open' : ''}`}>
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark">{settings.name.trim().slice(0, 1).toUpperCase() || 'H'}</div><div><strong title={settings.name}>{settings.name}</strong></div></div>
      <div className="nav-label">WORKSPACE</div>
      <nav>{nav.map((n, i) => <button key={n} title={n} onClick={() => navigateTo(n)} className={`nav-item ${page === n ? 'selected' : ''}`}><span className="nav-icon">{['◫', '▦', '↗', '▤', '♙'][i]}</span>{n}{n === 'Point of sale' && <span className="nav-live"/>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="help-card"><div className="help-icon">✳</div><b>Need a hand?</b><p>Call or email for support.</p><button onClick={() => setSupportOpen(true)}>Contact support <span>↗</span></button></div>{canManageSettings && <button title="Settings" className={`nav-item settings ${page === 'Settings' ? 'selected' : ''}`} onClick={() => navigateTo('Settings')}><span className="nav-icon">⚙</span>Settings</button>}<div className="profile"><div className="profile-pic">{currentStaff.name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</div><div><b>{currentStaff.name}</b><small>{currentStaff.role}</small></div></div></div>
    </aside>
    <button className="sidebar-overlay" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} tabIndex={sidebarOpen ? 0 : -1}/>

    <main className="main-area">
      <header className="topbar"><button className="sidebar-toggle" onClick={toggleSidebar} aria-label={sidebarOpen ? 'Close navigation' : sidebarCollapsed ? 'Expand navigation' : 'Collapse navigation'} aria-expanded={sidebarOpen}>☰</button><div className="breadcrumbs">Operations <span>/</span> {page}</div><div className="top-actions">{shift.open ? <div className="shift-active" role="status" aria-live="off"><b>Shift timer · {shiftStartedAt ? formatElapsed(shiftElapsed) : '--:--:--'}</b><small>Started {shiftStartedAt ? shiftStartedAt.toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' }) : 'time unavailable'}</small></div> : <button className="start-shift-button" onClick={startShift}>Start shift</button>}<button className="logout-button" onClick={logoutUser}>Logout</button></div></header>
      {page === 'Point of sale' ? <>
        <section className="page-heading"><div><div className="eyebrow">{new Date().toLocaleDateString('en-KE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).toUpperCase()} <span className="heading-dot">·</span> {shift.open ? 'SHIFT STARTED' : 'SHIFT NOT STARTED'}</div><h1>Good morning, {currentStaff.name.split(' ')[0]} <span className="wave">✳</span></h1><p>{shift.open ? 'Ready to serve. Let’s make today a good one.' : 'Start your shift before taking sales.'}</p></div></section>
        <div className="pos-layout">
          <section className="catalog">
            <div className="section-head"><div><h2>Start an order</h2><p>Choose items to add to the current sale.</p></div><div className="catalog-tools"><label className="search"><span>⌕</span><input value={query} onChange={(e) => { setQuery(e.target.value); setCatalogPage(1); }} placeholder="Search items..."/></label></div></div>
            <div className="category-tabs">{['All items', 'Food', 'Beverages'].map((c) => <button className={category === c ? 'active' : ''} key={c} onClick={() => { setCategory(c); setCatalogPage(1); }}>{c}<span>{c === 'All items' ? products.length : products.filter((x) => x.category === c).length}</span></button>)}</div>
            <div className="item-grid">{visibleCatalogProducts.map((item) => <button className="item-card" key={item.id} disabled={item.stock === 0} onClick={() => add(item)}><div className={`item-art ${item.color}`}>{productPhoto(item) ? <img src={productPhoto(item)} alt={item.name} loading="lazy"/> : <span>{item.icon}</span>}{item.tag && <em>{item.tag}</em>}{item.stock === 0 ? <em className="sold-out">Out of stock</em> : <i>＋</i>}</div><div className="item-info"><div><h3>{item.name}</h3><p>{item.desc}</p></div><b>{money(item.price)}</b></div></button>)}</div>
            {filtered.length === 0 && <div className="empty-results">No items match “{query}”.</div>}
            <div className="catalog-foot"><span>Showing <b>{catalogFirstItem}–{catalogLastItem}</b> of <b>{filtered.length}</b> matching items</span><PageControls page={catalogPage} pageCount={catalogPageCount} total={filtered.length} onPageChange={setCatalogPage}/><button onClick={() => setPage('Inventory')}>Manage items <span>↗</span></button></div>
          </section>
          <aside className="order-panel">
            <div className="order-top"><div><div className="order-title"><h2>Current order</h2></div><p>{new Date().toLocaleDateString('en-KE', { weekday: 'long', day: 'numeric', month: 'long' })}</p></div><button className="more-btn" onClick={() => { clear(); setNotice('Current order cleared.'); }} aria-label="Clear order">···</button></div>

            <div className="order-items">{cart.length ? cart.map((item) => <div className="cart-row" key={item.id}><div className={`cart-thumb ${item.color}`}>{productPhoto(item) ? <img src={productPhoto(item)} alt="" loading="lazy"/> : item.icon}</div><div className="cart-info"><b>{item.name}</b><small>{money(item.price)} each</small><div className="quantity"><button onClick={() => change(item.id, -1)} aria-label={`Remove one ${item.name}`}>−</button><span>{item.qty}</span><button onClick={() => change(item.id, 1)} aria-label={`Add one ${item.name}`}>＋</button></div></div><strong>{money(item.price * item.qty)}</strong><button className="cart-remove" onClick={() => remove(item.id)} aria-label={`Delete ${item.name} from this order`} title="Remove item">×</button></div>) : <div className="empty-cart"><div className="empty-cart-icon">▧</div><b>Your order is empty</b><p>Choose an item from the menu to get started.</p></div>}</div>
            <div className="order-bottom"><div className="totals"><div><span>Subtotal <small>({count} {count === 1 ? 'item' : 'items'})</small></span><b>{money(subtotal)}</b></div>{settings.taxEnabled && <div><span>Tax <small>(item rates)</small></span><b>{money(tax)}</b></div>}<div className="total-line"><span>Total due</span><strong>{money(total)}</strong></div></div><div className="payment-label">PAYMENT METHOD</div><div className="payment-options">{['Cash', 'M-Pesa Till', 'M-Pesa Mobile'].map((method) => <button key={method} className={payment === method ? 'chosen' : ''} onClick={() => setPayment(method)}>{method === 'Cash' && <span>▣</span>}{method}</button>)}</div><button disabled={!cart.length || !shift.open || !payment} className="charge-btn" onClick={checkout}><span>{!shift.open ? 'Start shift to sell' : !payment ? 'Confirm payment first' : 'Complete sale'}</span><b>{money(total)} <i>→</i></b></button><div className="secure-note">Confirm cash received or the M-Pesa phone prompt before selecting a method.</div></div>
          </aside>
        </div>
      </> : page === 'Overview' ? <section className="management-page">
        <div className="management-heading"><div><div className="eyebrow">HOTEL OPERATIONS</div><h1>Today at a glance</h1><p>Here’s how your hotel is doing today.</p></div><button className="primary-small" onClick={() => setPage('Point of sale')}>＋ New sale</button></div>
        <div className="metric-grid"><div className="metric-card"><span>Today's sales</span><b>{money(sales.filter((s) => s.status === 'Completed' && new Date(s.date).toDateString() === new Date().toDateString()).reduce((n, s) => n + s.total, 0))}</b><small>{sales.filter((s) => s.status === 'Completed' && new Date(s.date).toDateString() === new Date().toDateString()).length} completed transactions</small></div><div className="metric-card"><span>Transactions</span><b>{sales.filter((s) => s.status === 'Completed' && new Date(s.date).toDateString() === new Date().toDateString()).length}</b><small>Sales recorded today</small></div><div className="metric-card"><span>Items to restock</span><b>{products.filter((p) => p.stock !== null && p.stock <= 5).length}</b><small>Items with 5 units or less</small></div><div className="metric-card"><span>Catalog items</span><b>{products.length}</b><small>Across hotel outlets</small></div></div>
        <div className="management-card"><div className="management-card-head"><div><h2>Recent sales</h2><p>Latest completed transactions</p></div><button onClick={() => setPage('Sales')}>View all sales <span>→</span></button></div>{sales.some((s) => s.status === 'Completed') ? <div className="table-scroll"><table><thead><tr><th>RECEIPT</th><th>TIME</th><th>ITEMS</th><th>PAYMENT</th><th className="right">TOTAL</th></tr></thead><tbody>{sales.filter((s) => s.status === 'Completed').slice(0, 5).map((s) => <tr key={s.id} onClick={() => setReceipt(s)}><td><b>{s.id}</b></td><td>{new Date(s.date).toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' })}</td><td>{s.items.reduce((n, x) => n + x.qty, 0)} items</td><td><span className="status-pill">{s.payment}</span></td><td className="right"><b>{money(s.total)}</b></td></tr>)}</tbody></table></div> : <div className="table-empty">Your completed sales will appear here.</div>}</div>
        <div className="management-card"><div className="management-card-head"><div><h2>Stock to watch</h2><p>Items that may need a restock</p></div><button onClick={() => setPage('Inventory')}>Open inventory <span>→</span></button></div><div className="stock-watch">{products.filter((p) => p.stock !== null && p.stock <= 5).length ? products.filter((p) => p.stock !== null && p.stock <= 5).map((p) => <div key={p.id}><span className={`cart-thumb ${p.color}`}>{productPhoto(p) ? <img src={productPhoto(p)} alt="" loading="lazy"/> : p.icon}</span><b>{p.name}</b><span className="low-stock">{p.stock} left</span></div>) : <div className="table-empty">All tracked items have more than 5 units in stock.</div>}</div></div>
      </section> : page === 'Sales' ? <section className="management-page">
        <div className="management-heading"><div><div className="eyebrow">TRANSACTION RECORDS</div><h1>Sales</h1><p>Review sales, reprint receipts, and resolve transactions with manager approval.</p></div><button className="primary-small" onClick={() => setPage('Point of sale')}>＋ New sale</button></div>
        <div className="metric-grid compact"><div className="metric-card"><span>All-time sales</span><b>{money(sales.filter((s) => s.status === 'Completed').reduce((n, s) => n + s.total, 0))}</b><small>{sales.filter((s) => s.status === 'Completed').length} completed transactions</small></div><div className="metric-card"><span>Cash payments</span><b>{sales.filter((s) => s.status === 'Completed' && s.payment === 'Cash').length}</b><small>Recorded transactions</small></div><div className="metric-card"><span>M-Pesa Till</span><b>{sales.filter((s) => s.status === 'Completed' && s.payment === 'M-Pesa Till').length}</b><small>Recorded transactions</small></div><div className="metric-card"><span>M-Pesa Mobile</span><b>{sales.filter((s) => s.status === 'Completed' && s.payment === 'M-Pesa Mobile').length}</b><small>Recorded transactions</small></div></div>
        <div className="management-card"><div className="management-card-head"><div><h2>All transactions</h2><p>Select a sale to view and reprint its receipt.</p></div><span className="table-count">{filteredSales.length} of {sales.length}</span></div><div className="sales-filters"><label className="search"><span>⌕</span><input value={salesSearch} onChange={(e) => setSalesSearch(e.target.value)} placeholder="Search receipt, staff or item"/></label><select value={salesPayment} onChange={(e) => setSalesPayment(e.target.value)}><option>All payments</option><option>Cash</option><option>M-Pesa Till</option><option>M-Pesa Mobile</option></select><select value={salesPeriod} onChange={(e) => setSalesPeriod(e.target.value)}><option>All time</option><option>Today</option><option>Last 7 days</option></select></div>{filteredSales.length ? <div className="table-scroll"><table><thead><tr><th>RECEIPT</th><th>DATE & TIME</th><th>ITEMS</th><th>PAYMENT</th><th>STATUS</th><th className="right">TOTAL</th>{canResolveSales && <th>ACTION</th>}</tr></thead><tbody>{filteredSales.map((s) => <tr key={s.id} onClick={() => setReceipt(s)}><td><b>{s.id}</b></td><td>{new Date(s.date).toLocaleString('en-KE', { dateStyle: 'medium', timeStyle: 'short' })}</td><td>{s.items.reduce((n, x) => n + x.qty, 0)} items</td><td><span className="status-pill">{s.payment}</span></td><td><span className={`status-pill ${s.status !== 'Completed' ? 'resolved' : ''}`}>{s.status || 'Completed'}</span></td><td className="right"><b>{money(s.total, s.hotel?.currency)}</b></td>{canResolveSales && <td><button className="table-action" disabled={s.status && s.status !== 'Completed'} onClick={(event) => { event.stopPropagation(); setSaleResolution({ sale: s, action: 'void', reason: '', restock: true }); }}>{s.status && s.status !== 'Completed' ? 'Resolved' : 'Void / refund'}</button></td>}</tr>)}</tbody></table></div> : <div className="table-empty">{sales.length ? 'No transactions match these filters.' : 'No sales yet. Complete a sale from the point of sale screen to see it here.'}</div>}</div>
      </section> : page === 'Inventory' ? <section className="management-page">
        <div className="management-heading"><div><div className="eyebrow">HOTEL CATALOG & STOCK</div><h1>Inventory</h1><p>Manage items, prices, and tracked stock quantities.</p></div>{canManageCatalog && <button className="primary-small" onClick={() => setNewItemOpen((open) => !open)}>{newItemOpen ? '× Close' : '＋ Add item'}</button>}</div>
        {newItemOpen && canManageCatalog && <form className="new-item-form" onSubmit={createItem}><label>Item name<input required value={newItem.name} onChange={(e) => setNewItem({ ...newItem, name: e.target.value })} placeholder="e.g. House salad"/></label><label>Category<select value={newItem.category} onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}><option>Food</option><option>Beverages</option></select></label><FoodPhotoSelect value={newItem.photo} onChange={(e) => setNewItem({ ...newItem, photo: e.target.value })}/><label>Price ({settings.currency})<input required min="1" type="number" value={newItem.price} onChange={(e) => setNewItem({ ...newItem, price: e.target.value })} placeholder="0"/></label><label>Tax rate (%)<input min="0" max="100" step="0.01" type="number" value={newItem.taxRate} onChange={(e) => setNewItem({ ...newItem, taxRate: e.target.value })} placeholder={`Hotel default: ${settings.taxRate}`}/></label><label>Starting stock<input min="0" type="number" value={newItem.stock} onChange={(e) => setNewItem({ ...newItem, stock: e.target.value })}/></label><button className="primary-small" type="submit">Save item <span>→</span></button></form>}
        {editItemId && <form className="new-item-form inventory-edit" onSubmit={saveProduct}><div className="edit-form-title">Edit catalog item</div><label>Item name<input required value={editItem.name} onChange={(e) => setEditItem({ ...editItem, name: e.target.value })}/></label><label>Description<input value={editItem.desc} onChange={(e) => setEditItem({ ...editItem, desc: e.target.value })}/></label><FoodPhotoSelect value={editItem.photo} onChange={(e) => setEditItem({ ...editItem, photo: e.target.value })}/><label>Price ({settings.currency})<input required min="1" type="number" value={editItem.price} onChange={(e) => setEditItem({ ...editItem, price: e.target.value })}/></label><label>Tax rate (%)<input min="0" max="100" step="0.01" type="number" value={editItem.taxRate ?? ''} onChange={(e) => setEditItem({ ...editItem, taxRate: e.target.value })} placeholder={`Hotel default: ${settings.taxRate}`}/></label><button className="primary-small" type="submit">Save changes <span>→</span></button><button className="text-button" type="button" onClick={() => setEditItemId(null)}>Cancel</button></form>}
        <div className="metric-grid compact"><div className="metric-card"><span>Catalog items</span><b>{products.length}</b><small>Food and beverages</small></div><div className="metric-card"><span>Tracked stock</span><b>{products.filter((p) => p.stock !== null).length}</b><small>Food and beverage items</small></div><div className="metric-card"><span>Low stock</span><b>{products.filter((p) => p.stock !== null && p.stock <= 5).length}</b><small>5 units or less</small></div><div className="metric-card"><span>Out of stock</span><b>{products.filter((p) => p.stock === 0).length}</b><small>Unavailable in POS</small></div></div>
        <div className="management-card"><div className="management-card-head"><div><h2>Hotel items</h2><p>Stock quantities update automatically after checkout.</p></div><span className="table-count">{products.length} items</span></div><div className="table-scroll"><table><thead><tr><th>ITEM</th><th>CATEGORY</th><th>PRICE</th><th>IN STOCK</th><th>ADJUST STOCK</th><th>TAX</th>{(canManageCatalog || canDeleteProducts) && <th className="right">ACTIONS</th>}</tr></thead><tbody>{visibleInventoryProducts.map((p) => <tr key={p.id}><td><div className="inventory-name"><span className={`cart-thumb ${p.color}`}>{productPhoto(p) ? <img src={productPhoto(p)} alt="" loading="lazy"/> : p.icon}</span><b>{p.name}</b></div></td><td>{p.category}</td><td><b>{money(p.price)}</b></td><td>{p.stock === null ? <span className="status-pill">Not tracked</span> : <span className={p.stock <= 5 ? 'low-stock' : ''}>{p.stock} units</span>}</td><td>{p.stock === null ? '—' : canAdjustStock ? <div className="stock-controls"><button onClick={() => setStockAdjustment({ product: p, delta: -1, reason: '' })} aria-label={`Remove one ${p.name}`}>−</button><span>{p.stock}</span><button onClick={() => setStockAdjustment({ product: p, delta: 1, reason: '' })} aria-label={`Add one ${p.name}`}>＋</button></div> : 'Manager adjustment'}</td><td>{!settings.taxEnabled ? 'Off' : p.taxRate == null ? `Default ${settings.taxRate}%` : `${p.taxRate}%`}</td>{(canManageCatalog || canDeleteProducts) && <td className="right">{canManageCatalog && <button className="table-action" onClick={() => beginEditProduct(p)}>Edit</button>}{canDeleteProducts && <button className="table-action danger-action" onClick={() => setProductToDelete(p)}>Delete</button>}</td>}</tr>)}</tbody></table></div><PageControls page={inventoryPage} pageCount={inventoryPageCount} total={products.length} onPageChange={setInventoryPage}/></div>
        {canAdjustStock && <div className="management-card"><div className="management-card-head"><div><h2>Stock movement history</h2><p>Audited sales, adjustments, voids and refunds.</p></div><span className="table-count">Latest {stockMovements.length}</span></div>{stockMovements.length ? <div className="table-scroll"><table><thead><tr><th>DATE</th><th>ITEM</th><th>TYPE</th><th>CHANGE</th><th>STOCK</th><th>STAFF</th><th>REASON</th></tr></thead><tbody>{stockMovements.map((movement) => <tr key={movement.id}><td>{new Date(movement.date).toLocaleString('en-KE')}</td><td><b>{movement.product}</b></td><td>{movement.kind}</td><td>{movement.delta > 0 ? ' +' : ''}{movement.delta}</td><td>{movement.previousStock ?? '—'} → {movement.newStock ?? '—'}</td><td>{movement.staff}</td><td>{movement.reason}</td></tr>)}</tbody></table></div> : <div className="table-empty">Stock changes will be recorded here.</div>}</div>}
      </section> : page === 'Team' ? <section className="management-page">
        <div className="management-heading"><div><div className="eyebrow">STAFF & ACCESS</div><h1>Team</h1><p>Manage staff profiles and the role shown in the register.</p></div><button className="primary-small" onClick={() => setNewStaffOpen((open) => !open)}>{newStaffOpen ? '× Close' : '＋ Add staff'}</button></div>
        {newStaffOpen && <form className="new-item-form" onSubmit={createStaff}><label>Staff name<input required value={newStaff.name} onChange={(e) => setNewStaff({ ...newStaff, name: e.target.value })} placeholder="Full name"/></label><label>Username<input required minLength="3" value={newStaff.username} onChange={(e) => setNewStaff({ ...newStaff, username: e.target.value })} placeholder="Unique sign-in name"/></label><label>Temporary password<input required minLength="8" type="password" value={newStaff.password} onChange={(e) => setNewStaff({ ...newStaff, password: e.target.value })} placeholder="At least 8 characters"/></label><label>Role<select value={newStaff.role} onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value })}><option>Waiter</option><option>Waitress</option><option>Cashier</option><option>Supervisor</option><option>Manager</option>{currentStaff.isAdmin && <option>Administrator</option>}</select></label><button className="primary-small" type="submit">Add staff member <span>→</span></button></form>}
        <div className="metric-grid compact"><div className="metric-card"><span>Team members</span><b>{team.length}</b><small>Staff profiles saved here</small></div><div className="metric-card"><span>Active staff</span><b>{team.filter((person) => person.active).length}</b><small>Available in the staff switcher</small></div><div className="metric-card"><span>Current register user</span><b className="metric-name">{currentStaff.name}</b><small>{currentStaff.role}</small></div><div className="metric-card"><span>Register</span><b>{shift.open ? 'Open' : 'Closed'}</b><small>{shift.open ? `Since ${new Date(shift.startedAt).toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' })}` : 'Sales are paused'}</small></div></div>
        <div className="management-card"><div className="management-card-head"><div><h2>Staff directory</h2><p>Use the staff selector in the sidebar to change the current register user.</p></div><span className="table-count">{team.filter((person) => person.active).length} active</span></div><div className="table-scroll"><table><thead><tr><th>STAFF MEMBER</th><th>ROLE</th><th>REGISTER ACCESS</th>{currentStaff.isAdmin && <th>PERMISSIONS</th>}<th className="right">ACTION</th></tr></thead><tbody>{team.map((person) => <tr key={person.id}><td><div className="inventory-name"><span className="profile-pic">{person.name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</span><b>{person.name}{person.id === currentStaff.id ? ' · Current' : ''}</b></div></td><td>{person.role}</td><td><span className={`staff-status ${person.active ? 'active' : ''}`}>{person.active ? 'Active' : 'Inactive'}</span></td>{currentStaff.isAdmin && <td><div className="permission-list">{staffPermissions.map(([key, label]) => <label key={key} title={label}><input type="checkbox" checked={(person.permissions || []).includes(key)} onChange={() => updateStaffPermissions(person, key)}/><span>{label}</span></label>)}</div></td>}<td className="right"><button className="table-action" onClick={() => toggleStaff(person.id)}>{person.active ? 'Deactivate' : 'Activate'}</button></td></tr>)}</tbody></table></div></div>
        <div className="team-note">Each team member signs in with their own username and password. Manager and administrator permissions are enforced by the server.</div>
      </section> : page === 'Settings' ? <section className="management-page">
        <div className="management-heading"><div><div className="eyebrow">WORKSPACE CONFIGURATION</div><h1>Settings</h1><p>Set the hotel details and tax rate used on receipts and sales.</p></div></div>
        <form className="settings-form" onSubmit={saveHotelSettings}><div className="settings-section"><div className="settings-section-title"><span>⌂</span><div><h2>Hotel details</h2><p>These details appear in the workspace and on printed receipts.</p></div></div>{settings.hotelCode && <label>Hotel registration code<output className="hotel-code">{settings.hotelCode}</output><small>Assigned during hotel registration to identify this workspace. It is not needed at sign-in.</small></label>}<label>Hotel or property name<input required value={settings.name} onChange={(e) => setSettings({ ...settings, name: e.target.value })} placeholder="Hotel name"/></label><label>Location<input value={settings.location} onChange={(e) => setSettings({ ...settings, location: e.target.value })} placeholder="City, country"/></label></div><div className="settings-section"><div className="settings-section-title"><span>⌑</span><div><h2>Receipt details</h2><p>Business contact and footer information is saved with each sale.</p></div></div><label>Business PIN<input value={settings.businessPin || ''} onChange={(e) => setSettings({ ...settings, businessPin: e.target.value })} placeholder="Tax registration PIN"/></label><label>Receipt address<input value={settings.address || ''} onChange={(e) => setSettings({ ...settings, address: e.target.value })} placeholder="Address printed on receipt"/></label><label>Phone number<input value={settings.phone || ''} onChange={(e) => setSettings({ ...settings, phone: e.target.value })} placeholder="Hotel contact number"/></label><label>Receipt footer<input value={settings.receiptFooter || ''} onChange={(e) => setSettings({ ...settings, receiptFooter: e.target.value })} placeholder="Thank you for choosing us"/></label></div><div className="settings-section"><div className="settings-section-title"><span>%</span><div><h2>Sales defaults</h2><p>Tax is calculated at checkout and saved with each sale.</p></div></div><div className="settings-fields"><label className="tax-setting-toggle"><span><b>Apply tax to sales</b><small>Tax is off unless you turn this on.</small></span><input type="checkbox" checked={Boolean(settings.taxEnabled)} onChange={(e) => setSettings({ ...settings, taxEnabled: e.target.checked })}/></label>{settings.taxEnabled && <label>Default tax rate (%)<input type="number" min="0" max="100" step="0.01" value={settings.taxRate} onChange={(e) => setSettings({ ...settings, taxRate: e.target.value })}/><small>Items can use a different rate in Inventory.</small></label>}<label>Currency<select value={settings.currency} onChange={(e) => setSettings({ ...settings, currency: e.target.value })}><option>KSh</option><option>USD</option><option>TZS</option><option>UGX</option><option>EUR</option></select></label></div></div><div className="settings-actions"><span>Changes apply to new sales and receipts.</span><button className="primary-small" type="submit">Save settings <span>→</span></button></div></form>
      </section> : <section className="placeholder-page"><div className="eyebrow">HOTEL OPERATIONS</div><h1>{page}</h1><p>This workspace is ready for the {page.toLowerCase()} module.</p><div className="placeholder-card"><span>✳</span><h2>Let’s build this together</h2><p>The point of sale, inventory, and staff workflows are connected. We’ll continue expanding this workspace.</p><button className="primary-small" onClick={() => setPage('Point of sale')}>Back to point of sale <span>→</span></button></div></section>}
    </main>
    {stockAdjustment && <div className="modal-backdrop"><form className="approval-modal" onSubmit={(event) => { event.preventDefault(); updateStock(stockAdjustment.product.id, stockAdjustment.delta, stockAdjustment.reason); }}><h2>Adjust {stockAdjustment.product.name}</h2><p>Change stock by {stockAdjustment.delta > 0 ? '+1' : '−1'} unit. Enter why this change is needed.</p><label>Reason<input autoFocus required minLength={3} value={stockAdjustment.reason} onChange={(event) => setStockAdjustment({ ...stockAdjustment, reason: event.target.value })} placeholder="e.g. delivery received, damaged item"/></label><div className="approval-actions"><button type="button" className="outline-button" onClick={() => setStockAdjustment(null)}>Cancel</button><button className="charge-btn">Save adjustment</button></div></form></div>}
    {supportOpen && <div className="modal-backdrop support-backdrop" onClick={() => setSupportOpen(false)}><section className="approval-modal support-modal" role="dialog" aria-modal="true" aria-labelledby="support-title" onClick={(event) => event.stopPropagation()}><h2 id="support-title">Contact support</h2><p>Choose how you’d like to get in touch.</p><a className="support-contact-option" href="tel:0710992763"><span>Call</span><b>0710992763</b></a><a className="support-contact-option" href="mailto:ernesthuku@gmail.com"><span>Email</span><b>ernesthuku@gmail.com</b></a><div className="approval-actions"><button className="outline-button" onClick={() => setSupportOpen(false)}>Close</button></div></section></div>}
    {productToDelete && <div className="modal-backdrop"><div className="approval-modal"><h2>Delete catalog item?</h2><p>{productToDelete.name} will be removed from the POS. Previous receipts and stock history will be kept.</p><div className="approval-actions"><button type="button" className="outline-button" onClick={() => setProductToDelete(null)}>Cancel</button><button type="button" className="charge-btn danger-button" onClick={deleteProduct}>Delete item</button></div></div></div>}
    {saleResolution && <div className="modal-backdrop"><form className="approval-modal" onSubmit={resolveSale}><h2>Manager approval</h2><p>Resolve receipt {saleResolution.sale.id}. This action cannot be reversed.</p><label>Action<select value={saleResolution.action} onChange={(event) => setSaleResolution({ ...saleResolution, action: event.target.value })}><option value="void">Void sale</option><option value="refund">Refund sale</option></select></label>{saleResolution.action === 'refund' && <label className="checkbox-label"><input type="checkbox" checked={saleResolution.restock} onChange={(event) => setSaleResolution({ ...saleResolution, restock: event.target.checked })}/> Return items to stock</label>}<label>Reason<input autoFocus required minLength={3} value={saleResolution.reason} onChange={(event) => setSaleResolution({ ...saleResolution, reason: event.target.value })} placeholder="Reason for void or refund"/></label><div className="approval-actions"><button type="button" className="outline-button" onClick={() => setSaleResolution(null)}>Cancel</button><button className="charge-btn">Approve {saleResolution.action}</button></div></form></div>}
    {notice && <div key={notice} className="toast" role="status">{notice}<button onClick={() => setNotice('')}>×</button></div>}
    {receipt && <div className="modal-backdrop" onClick={() => setReceipt(null)}><div className="receipt-modal" onClick={(e) => e.stopPropagation()}><button className="modal-close" onClick={() => setReceipt(null)}>×</button><div className="receipt" id="receipt"><div className="receipt-logo">h</div><h2>{receiptHotel.name}</h2><p>{receiptHotel.address || receiptHotel.location}</p>{receiptHotel.businessPin && <p>PIN: {receiptHotel.businessPin}</p>}{receiptHotel.phone && <p>Tel: {receiptHotel.phone}</p>}<div className="receipt-rule"/><div className="receipt-row"><span>Receipt</span><b>{receipt.id}</b></div><div className="receipt-row"><span>Date</span><span>{new Date(receipt.date).toLocaleString('en-KE')}</span></div><div className="receipt-row"><span>Served by</span><span>{receiptStaff}</span></div><div className="receipt-rule"/>{receipt.items.map((x) => <div className="receipt-row" key={x.id}><span>{x.qty} × {x.name}</span><b>{money(x.qty * x.price, receiptHotel.currency)}</b></div>)}<div className="receipt-rule"/><div className="receipt-row"><span>Subtotal</span><span>{money(receipt.subtotal, receiptHotel.currency)}</span></div>{receipt.tax > 0 && (receipt.taxBreakdown?.length ? receipt.taxBreakdown : [{ rate: receipt.taxRate, amount: receipt.tax }]).map((taxLine) => <div className="receipt-row" key={taxLine.rate}><span>Tax ({taxLine.rate}%)</span><span>{money(taxLine.amount, receiptHotel.currency)}</span></div>)}<div className="receipt-row receipt-total"><b>{receipt.status === 'Refunded' ? 'Refunded' : receipt.status === 'Voided' ? 'Voided total' : 'Total'}</b><b>{money(receipt.total, receiptHotel.currency)}</b></div><div className="receipt-row"><span>Payment</span><span>{receipt.payment}</span></div><div className="receipt-rule"/><p className="receipt-thanks">{receipt.hotel?.receiptFooter || receiptHotel.receiptFooter || `Thank you for choosing ${receiptHotel.name}.`}</p>{receipt.status && receipt.status !== 'Completed' && <p className="receipt-thanks">{receipt.status.toUpperCase()}: {receipt.resolutionReason}{receipt.resolvedBy ? ` · Approved by ${receipt.resolvedBy}` : ''}{receipt.resolvedAt ? ` · ${new Date(receipt.resolvedAt).toLocaleString('en-KE')}` : ''}</p>}<p className="receipt-footer">Powered by Django Haven POS</p></div><div className="receipt-actions"><button className="outline-button" onClick={() => setReceipt(null)}>Done</button><button className="charge-btn" onClick={printReceipt}>Print receipt <span>⌘ P</span></button></div></div></div>}
    {receipt && <div className="print-only"><div className="receipt"><div className="receipt-logo">h</div><h2>{receiptHotel.name}</h2><p>{receiptHotel.address || receiptHotel.location}</p>{receiptHotel.businessPin && <p>PIN: {receiptHotel.businessPin}</p>}{receiptHotel.phone && <p>Tel: {receiptHotel.phone}</p>}<div className="receipt-rule"/><div className="receipt-row"><span>Receipt</span><b>{receipt.id}</b></div><div className="receipt-row"><span>Date</span><span>{new Date(receipt.date).toLocaleString('en-KE')}</span></div><div className="receipt-row"><span>Served by</span><span>{receiptStaff}</span></div><div className="receipt-rule"/>{receipt.items.map((x) => <div className="receipt-row" key={x.id}><span>{x.qty} × {x.name}</span><b>{money(x.qty * x.price, receiptHotel.currency)}</b></div>)}<div className="receipt-rule"/><div className="receipt-row"><span>Subtotal</span><span>{money(receipt.subtotal, receiptHotel.currency)}</span></div>{receipt.tax > 0 && (receipt.taxBreakdown?.length ? receipt.taxBreakdown : [{ rate: receipt.taxRate, amount: receipt.tax }]).map((taxLine) => <div className="receipt-row" key={taxLine.rate}><span>Tax ({taxLine.rate}%)</span><span>{money(taxLine.amount, receiptHotel.currency)}</span></div>)}<div className="receipt-row receipt-total"><b>{receipt.status === 'Refunded' ? 'Refunded' : receipt.status === 'Voided' ? 'Voided total' : 'Total'}</b><b>{money(receipt.total, receiptHotel.currency)}</b></div><div className="receipt-row"><span>Payment</span><span>{receipt.payment}</span></div><div className="receipt-rule"/><p className="receipt-thanks">{receipt.hotel?.receiptFooter || receiptHotel.receiptFooter || `Thank you for choosing ${receiptHotel.name}.`}</p>{receipt.status && receipt.status !== 'Completed' && <p className="receipt-thanks">{receipt.status.toUpperCase()}: {receipt.resolutionReason}{receipt.resolvedBy ? ` · Approved by ${receipt.resolvedBy}` : ''}{receipt.resolvedAt ? ` · ${new Date(receipt.resolvedAt).toLocaleString('en-KE')}` : ''}</p>}</div></div>}
  </div>;
}

createRoot(document.getElementById('root')).render(<App />);
