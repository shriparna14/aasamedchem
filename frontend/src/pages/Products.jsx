import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { productService, quotationService } from '../services/api';
import { convertToBaseUnit, calculatePrice, formatDisplayPrice, formatDisplayQuantity } from '../utils/conversion';
import {
  Search,
  Filter,
  Plus,
  ShoppingCart,
  Trash2,
  ChevronRight,
  Eye,
  FileSpreadsheet,
  X,
  Scale,
  Pill,
  Loader
} from 'lucide-react';
import Big from 'big.js';

export default function Products() {
  const { isBuyer, isAdmin, isSeller } = useAuth();
  const { showToast } = useToast();

  // Search & Filters state
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [dimensionType, setDimensionType] = useState('');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // RFQ Basket state for Buyers
  const [basket, setBasket] = useState([]);
  const [basketOpen, setBasketOpen] = useState(false);
  const [remarks, setRemarks] = useState('');

  // Fetch products
  const fetchProducts = async () => {
    setLoading(true);
    try {
      const data = await productService.getAll({
        search,
        category,
        dimension_type: dimensionType,
        page,
        limit: 8
      });
      setProducts(data.products);
      setTotalPages(data.pagination.totalPages);
    } catch (error) {
      console.error('Error loading products:', error);
      showToast('Error loading products list', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [search, category, dimensionType, page]);

  // Add product to RFQ Basket
  const addToBasket = (product) => {
    const exists = basket.find((item) => item.product.id === product.id);
    if (exists) {
      showToast(`${product.name} is already in your RFQ basket`, 'info');
      return;
    }
    
    // Default unit based on dimension
    const defaultUnit = product.dimension_type === 'weight' ? 'kg'
                      : product.dimension_type === 'volume' ? 'L'
                      : 'item';

    setBasket([
      ...basket,
      {
        product,
        requested_quantity: '1',
        requested_unit: defaultUnit,
        base_quantity: convertToBaseUnit('1', defaultUnit),
        calculated_price: calculatePrice(convertToBaseUnit('1', defaultUnit), product.price_per_base_unit)
      }
    ]);
    setBasketOpen(true);
    showToast(`Added ${product.name} to RFQ Basket`, 'success');
  };

  // Remove from RFQ Basket
  const removeFromBasket = (productId) => {
    setBasket(basket.filter((item) => item.product.id !== productId));
  };

  // Update item in RFQ Basket
  const updateBasketItem = (productId, field, value) => {
    setBasket(
      basket.map((item) => {
        if (item.product.id === productId) {
          const updated = { ...item, [field]: value };
          
          // Re-calculate conversions
          if (field === 'requested_quantity' || field === 'requested_unit') {
            try {
              if (updated.requested_quantity && !isNaN(updated.requested_quantity) && parseFloat(updated.requested_quantity) > 0) {
                const baseQty = convertToBaseUnit(updated.requested_quantity, updated.requested_unit);
                updated.base_quantity = baseQty;
                updated.calculated_price = calculatePrice(baseQty, item.product.price_per_base_unit);
              } else {
                updated.base_quantity = '0';
                updated.calculated_price = '0';
              }
            } catch (e) {
              console.error(e);
            }
          }
          return updated;
        }
        return item;
      })
    );
  };

  // Calculate RFQ Basket Grand Total
  const getBasketTotal = () => {
    let total = new Big('0');
    basket.forEach((item) => {
      total = total.plus(new Big(item.calculated_price || '0'));
    });
    return total.toFixed(10);
  };

  // Submit Quotation RFQ
  const submitQuotation = async () => {
    if (basket.length === 0) return;

    // Validate quantities
    const invalidItem = basket.find(
      (item) => !item.requested_quantity || isNaN(item.requested_quantity) || parseFloat(item.requested_quantity) <= 0
    );

    if (invalidItem) {
      showToast(`Please enter a valid quantity for ${invalidItem.product.name}`, 'warning');
      return;
    }

    try {
      const payload = {
        remarks,
        items: basket.map((item) => ({
          product_id: item.product.id,
          requested_quantity: parseFloat(item.requested_quantity),
          requested_unit: item.requested_unit
        }))
      };

      await quotationService.create(payload);
      showToast('Quotation request submitted successfully!', 'success');
      setBasket([]);
      setRemarks('');
      setBasketOpen(false);
    } catch (error) {
      console.error('Error submitting quotation:', error);
      showToast(error.response?.data?.message || 'Error submitting RFQ', 'error');
    }
  };

  return (
    <div className="space-y-6 relative min-h-screen pb-20">
      {/* 1. Header controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Products Catalog</h1>
          <p className="text-slate-500 text-xs mt-1">
            Search chemical databases and add Active Pharmaceutical Ingredients (APIs) to quotation baskets.
          </p>
        </div>
        
        {/* Sourcing cart badge for buyers */}
        {isBuyer && basket.length > 0 && (
          <button
            onClick={() => setBasketOpen(true)}
            className="flex items-center gap-2.5 px-5 py-3 rounded-xl bg-amber-600 hover:bg-amber-500 font-semibold text-xs text-white shadow-lg shadow-amber-500/20 transition-all duration-200 cursor-pointer"
          >
            <ShoppingCart size={16} />
            RFQ Basket ({basket.length}) - {formatDisplayPrice(getBasketTotal())}
          </button>
        )}
      </div>

      {/* 2. Filters Grid */}
      <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Search Input */}
        <div className="relative">
          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500 pointer-events-none">
            <Search size={16} />
          </span>
          <input
            type="text"
            placeholder="Search by Name, SKU, CAS No..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full bg-white border border-slate-250 rounded-xl py-2.5 pl-10 pr-4 text-xs focus:outline-none focus:ring-1 focus:ring-primary-500 text-slate-800"
          />
        </div>

        {/* Category Dropdown */}
        <div className="relative">
          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500 pointer-events-none">
            <Filter size={16} />
          </span>
          <select
            value={category}
            onChange={(e) => { setCategory(e.target.value); setPage(1); }}
            className="w-full bg-white border border-slate-250 rounded-xl py-2.5 pl-10 pr-4 text-xs focus:outline-none focus:ring-1 focus:ring-primary-500 text-slate-800 appearance-none"
          >
            <option value="">All Categories</option>
            <option value="API">API (Active Ingredient)</option>
            <option value="Solvent">Solvent</option>
            <option value="Excipient">Excipient</option>
            <option value="Reagent">Reagent</option>
          </select>
        </div>

        {/* Dimension Dropdown */}
        <div className="relative">
          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500 pointer-events-none">
            <Scale size={16} />
          </span>
          <select
            value={dimensionType}
            onChange={(e) => { setDimensionType(e.target.value); setPage(1); }}
            className="w-full bg-white border border-slate-250 rounded-xl py-2.5 pl-10 pr-4 text-xs focus:outline-none focus:ring-1 focus:ring-primary-500 text-slate-800 appearance-none"
          >
            <option value="">All Dimension Types</option>
            <option value="weight">Weight (g, kg)</option>
            <option value="volume">Volume (mL, L)</option>
            <option value="count">Count (item)</option>
          </select>
        </div>
      </div>

      {/* 3. Catalog Products Grid */}
      {loading ? (
        <div className="h-[40vh] flex items-center justify-center">
          <Loader className="animate-spin text-primary-500 h-8 w-8" />
        </div>
      ) : products.length === 0 ? (
        <div className="h-[30vh] border border-slate-200 border-dashed rounded-2xl flex flex-col items-center justify-center text-slate-400 gap-2 bg-white shadow-sm">
          <Pill size={32} className="text-slate-400" />
          <p className="text-sm font-medium">No pharmaceutical products matching criteria.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((product) => (
            <div
              key={product.id}
              className="bg-white border border-slate-200 hover:border-slate-350 shadow-sm rounded-2xl p-5 flex flex-col justify-between transition-all duration-200 hover:translate-y-[-2px] group"
            >
              <div className="space-y-4">
                {/* Header Tag */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-md bg-primary-50 border border-primary-100 text-primary-700 uppercase tracking-wider">
                    {product.category}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full border text-[8px] font-bold uppercase tracking-wider ${
                    product.status === 'ACTIVE' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' :
                    product.status === 'OUT_OF_STOCK' ? 'bg-amber-50 border-amber-200 text-amber-700' :
                    'bg-rose-50 border-rose-200 text-rose-700'
                  }`}>
                    {product.status === 'OUT_OF_STOCK' ? 'Out of Stock' : product.status}
                  </span>
                </div>

                {/* Title */}
                <div>
                  <h3 className="text-sm font-bold text-slate-900 group-hover:text-primary-600 transition-colors line-clamp-1" title={product.name}>
                    {product.name}
                  </h3>
                </div>

                {/* Product Technical Specs Grid (ERP Style) */}
                <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200/60">
                  <div className="space-y-0.5">
                    <span className="text-[7.5px] text-slate-500 uppercase tracking-wider block font-bold">CAS Registry</span>
                    <span className="font-mono text-[9.5px] text-slate-800 font-bold block truncate" title={product.cas_number}>
                      {product.cas_number}
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[7.5px] text-slate-500 uppercase tracking-wider block font-bold">SKU Code</span>
                    <span className="font-mono text-[9.5px] text-slate-600 font-medium block truncate" title={product.sku}>
                      {product.sku}
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[7.5px] text-slate-500 uppercase tracking-wider block font-bold">Dimension</span>
                    <span className="text-[9.5px] text-slate-600 capitalize block truncate">
                      {product.dimension_type} ({product.base_unit})
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[7.5px] text-slate-500 uppercase tracking-wider block font-bold">Quality Standard</span>
                    <span className="text-[9px] text-emerald-600 font-bold block truncate uppercase">
                      GMP Standard
                    </span>
                  </div>
                </div>

                {/* Description */}
                <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed h-8">
                  {product.description || 'No description provided.'}
                </p>

                {/* Price block */}
                <div className="pt-3 border-t border-slate-100 flex justify-between items-baseline">
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">Unit Price</span>
                  <div className="text-right">
                    <span className="text-sm font-extrabold text-slate-900">
                      {formatDisplayPrice(product.price_per_base_unit)}
                    </span>
                    <span className="text-[9px] text-slate-500 ml-1">/ {product.base_unit}</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-5 flex gap-2 pt-2 border-t border-slate-100">
                <Link
                  to={`/products/${product.id}`}
                  className="flex-1 py-2 rounded-xl text-[11px] font-bold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 flex items-center justify-center gap-1 transition-all shadow-sm"
                >
                  <Eye size={12} />
                  Details
                </Link>

                {isBuyer && (
                  <button
                    disabled={product.status !== 'ACTIVE'}
                    onClick={() => addToBasket(product)}
                    className={`flex-1 py-2 rounded-xl text-[11px] font-bold text-white flex items-center justify-center gap-1 transition-all cursor-pointer ${
                      product.status === 'ACTIVE'
                        ? 'bg-primary-600 hover:bg-primary-500 shadow-lg shadow-primary-500/10'
                        : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                    }`}
                  >
                    <Plus size={12} />
                    Add RFQ
                  </button>
                )}

                {(isAdmin || (isSeller && product.seller_id.toString() === useAuth().user?.id.toString())) && (
                  <Link
                    to="/inventory"
                    className="flex-1 py-2 rounded-xl text-[11px] font-bold bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 flex items-center justify-center gap-1 transition-all"
                  >
                    Manage
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 4. Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-4 mt-8">
          <button
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
            className="px-4 py-2 bg-white border border-slate-250 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-50 disabled:opacity-40 transition-colors shadow-sm cursor-pointer"
          >
            Previous
          </button>
          <span className="text-xs text-slate-550 font-medium">
            Page {page} of {totalPages}
          </span>
          <button
            disabled={page === totalPages}
            onClick={() => setPage(page + 1)}
            className="px-4 py-2 bg-white border border-slate-250 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-50 disabled:opacity-40 transition-colors shadow-sm cursor-pointer"
          >
            Next
          </button>
        </div>
      )}

      {/* 5. BUYER RFQ BASKET SLIDE-OUT DRAWER */}
      {isBuyer && basketOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm"
            onClick={() => setBasketOpen(false)}
          />

          {/* Drawer content */}
          <div className="relative w-full max-w-md bg-white border-l border-slate-200 h-full flex flex-col justify-between shadow-2xl animate-slide-right">
            {/* Header */}
            <div className="h-16 flex items-center justify-between px-6 border-b border-slate-200 bg-slate-50/50">
              <div className="flex items-center gap-2">
                <ShoppingCart className="text-amber-600" size={18} />
                <h3 className="font-extrabold text-sm text-slate-900">Quotation RFQ Basket</h3>
              </div>
              <button
                onClick={() => setBasketOpen(false)}
                className="text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Basket Items List */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {basket.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-2">
                  <ShoppingCart size={28} className="text-slate-300" />
                  <p className="text-xs font-medium">Your basket is empty. Add products to request quote.</p>
                </div>
              ) : (
                basket.map((item) => (
                  <div
                    key={item.product.id}
                    className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 shadow-sm"
                  >
                    {/* Item Title & Delete */}
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <h4 className="text-xs font-bold text-slate-900 line-clamp-1">{item.product.name}</h4>
                        <span className="text-[9px] text-slate-500 font-mono mt-0.5 block">{item.product.sku}</span>
                      </div>
                      <button
                        onClick={() => removeFromBasket(item.product.id)}
                        className="text-rose-600 hover:text-rose-700 p-1 hover:bg-slate-100 rounded cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>

                    {/* Inputs Row (Quantity & Unit) */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[10px] text-slate-500 font-semibold mb-1 block">Request Qty</label>
                        <input
                          type="number"
                          step="any"
                          value={item.requested_quantity}
                          onChange={(e) => updateBasketItem(item.product.id, 'requested_quantity', e.target.value)}
                          className="w-full bg-white border border-slate-250 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-500 font-semibold mb-1 block">Unit Type</label>
                        <select
                          value={item.requested_unit}
                          onChange={(e) => updateBasketItem(item.product.id, 'requested_unit', e.target.value)}
                          className="w-full bg-white border border-slate-250 rounded-lg px-2 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                        >
                          {item.product.dimension_type === 'weight' && (
                            <>
                              <option value="g">g (Grams)</option>
                              <option value="kg">kg (Kilograms)</option>
                            </>
                          )}
                          {item.product.dimension_type === 'volume' && (
                            <>
                              <option value="mL">mL (Milliliters)</option>
                              <option value="L">L (Liters)</option>
                            </>
                          )}
                          {item.product.dimension_type === 'count' && (
                            <option value="item">item (Count)</option>
                          )}
                        </select>
                      </div>
                    </div>

                    {/* Conversions Output */}
                    <div className="bg-white p-2.5 rounded-lg border border-slate-200 flex items-center justify-between text-[10px] text-slate-500 shadow-sm">
                      <span>Base Equivalency: <strong className="text-slate-800">{formatDisplayQuantity(item.base_quantity)} {item.product.base_unit}</strong></span>
                      <span className="font-mono text-primary-600 font-bold">{formatDisplayPrice(item.calculated_price)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Bottom Actions */}
            {basket.length > 0 && (
              <div className="p-6 border-t border-slate-200 bg-slate-50/50 space-y-4">
                {/* Remarks Input */}
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-500 font-semibold">Remarks / Custom Packaging Request</label>
                  <textarea
                    rows={2}
                    placeholder="Enter special shipping conditions, custom packaging demands, or discount notes..."
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    className="w-full bg-white border border-slate-250 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 resize-none"
                  />
                </div>

                {/* Aggregate Price Block */}
                <div className="flex justify-between items-center py-2">
                  <span className="text-xs font-semibold text-slate-500">Estimated RFQ Total:</span>
                  <span className="text-lg font-extrabold text-amber-700">{formatDisplayPrice(getBasketTotal())}</span>
                </div>

                <button
                  onClick={submitQuotation}
                  className="w-full py-3 bg-primary-600 hover:bg-primary-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-primary-500/10 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  <FileSpreadsheet size={14} />
                  Submit Quotation RFQ
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
