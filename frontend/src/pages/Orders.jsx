import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { orderService, productService } from '../services/api';
import { formatDisplayPrice, formatDisplayQuantity, convertToBaseUnit, calculatePrice } from '../utils/conversion';
import {
  ShoppingCart,
  Clock,
  Package,
  Truck,
  CheckCircle,
  XCircle,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  Plus,
  Trash2,
  X,
  Loader
} from 'lucide-react';
import Big from 'big.js';

export default function Orders() {
  const { user, isAdmin, isBuyer, isSeller } = useAuth();
  const { showToast } = useToast();

  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  
  // Direct Order Modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [directItems, setDirectItems] = useState([]);
  const [remarks, setRemarks] = useState('');

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const data = await orderService.getAll();
      setOrders(data.orders);
    } catch (error) {
      console.error('Error fetching orders:', error);
      showToast('Error loading orders list', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchCatalog = async () => {
    try {
      const data = await productService.getAll({ limit: 100 });
      setProducts(data.products);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchOrders();
    if (isBuyer) {
      fetchCatalog();
    }
  }, []);

  const toggleExpand = (id) => {
    setExpandedOrderId(expandedOrderId === id ? null : id);
  };

  const handleStatusUpdate = async (id, newStatus) => {
    setUpdatingId(id);
    try {
      await orderService.updateStatus(id, newStatus);
      showToast(`Order status updated to ${newStatus}`, 'success');
      fetchOrders();
    } catch (error) {
      console.error('Status update error:', error);
      showToast(error.response?.data?.message || 'Error updating order status', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  // Direct Order Item Operations
  const addDirectItemRow = () => {
    if (products.length === 0) return;
    const defaultProd = products[0];
    const defaultUnit = defaultProd.dimension_type === 'weight' ? 'kg'
                      : defaultProd.dimension_type === 'volume' ? 'L'
                      : 'item';

    setDirectItems([
      ...directItems,
      {
        product_id: defaultProd.id,
        quantity: '1',
        unit: defaultUnit,
        product: defaultProd
      }
    ]);
  };

  const removeDirectItemRow = (idx) => {
    setDirectItems(directItems.filter((_, i) => i !== idx));
  };

  const updateDirectItem = (idx, field, value) => {
    setDirectItems(
      directItems.map((item, i) => {
        if (i === idx) {
          const updated = { ...item, [field]: value };
          if (field === 'product_id') {
            const prod = products.find(p => p.id.toString() === value.toString());
            updated.product = prod;
            updated.unit = prod.dimension_type === 'weight' ? 'kg'
                         : prod.dimension_type === 'volume' ? 'L'
                         : 'item';
          }
          return updated;
        }
        return item;
      })
    );
  };

  const submitDirectOrder = async () => {
    if (directItems.length === 0) {
      showToast('Please add at least one item to direct order', 'warning');
      return;
    }

    const invalid = directItems.find(item => !item.quantity || isNaN(item.quantity) || parseFloat(item.quantity) <= 0);
    if (invalid) {
      showToast(`Please enter a valid quantity for ${invalid.product.name}`, 'warning');
      return;
    }

    try {
      const payload = {
        remarks,
        items: directItems.map(item => ({
          product_id: parseInt(item.product_id, 10),
          quantity: parseFloat(item.quantity),
          unit: item.unit
        }))
      };

      await orderService.create(payload);
      showToast('Direct order placed successfully!', 'success');
      setModalOpen(false);
      setDirectItems([]);
      setRemarks('');
      fetchOrders();
    } catch (error) {
      console.error('Direct order placement error:', error);
      showToast(error.response?.data?.message || 'Error processing direct order', 'error');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'PENDING': return 'text-amber-700 border-amber-200 bg-amber-50';
      case 'APPROVED': return 'text-emerald-700 border-emerald-200 bg-emerald-50';
      case 'PROCESSING': return 'text-indigo-700 border-indigo-200 bg-indigo-50';
      case 'SHIPPED': return 'text-blue-700 border-blue-200 bg-blue-50';
      case 'DELIVERED': return 'text-emerald-700 border-emerald-250 bg-emerald-50';
      case 'REJECTED':
      case 'CANCELLED': return 'text-rose-700 border-rose-200 bg-rose-50';
      default: return 'text-slate-700 border-slate-200 bg-slate-50';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'PENDING': return <Clock size={14} />;
      case 'APPROVED': return <Package size={14} />;
      case 'PROCESSING': return <Package size={14} className="animate-pulse" />;
      case 'SHIPPED': return <Truck size={14} />;
      case 'DELIVERED': return <CheckCircle size={14} />;
      case 'REJECTED':
      case 'CANCELLED': return <XCircle size={14} />;
      default: return null;
    }
  };

  return (
    <div className="space-y-6 animate-slide-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Orders Tracker</h1>
          <p className="text-slate-500 text-xs mt-1">
            Track pharmaceutical logistics, view batch items, and update delivery fulfillment workflows.
          </p>
        </div>

        {isBuyer && (
          <button
            onClick={() => { setModalOpen(true); addDirectItemRow(); }}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-primary-600 hover:bg-primary-500 text-xs font-bold text-white shadow-lg shadow-primary-500/20 transition-all duration-200 cursor-pointer"
          >
            <Plus size={16} />
            Direct Purchase Order
          </button>
        )}
      </div>

      {/* Orders List */}
      {loading ? (
        <div className="h-[40vh] flex items-center justify-center">
          <Loader className="animate-spin text-primary-500 h-8 w-8" />
        </div>
      ) : orders.length === 0 ? (
        <div className="h-[30vh] border border-slate-200 border-dashed rounded-2xl flex flex-col items-center justify-center text-slate-400 gap-2 bg-white shadow-sm">
          <ShoppingCart size={28} className="text-slate-400" />
          <p className="text-sm font-medium">No orders registered in the system.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const isExpanded = expandedOrderId === order.id;
            const isProcessing = updatingId === order.id;

            return (
              <div
                key={order.id}
                className={`bg-white border rounded-2xl overflow-hidden transition-all duration-200 shadow-sm
                  ${isExpanded ? 'border-slate-300 bg-white shadow-md' : 'border-slate-200 hover:border-slate-300'}`}
              >
                {/* Summary bar */}
                <div
                  onClick={() => toggleExpand(order.id)}
                  className="px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer select-none"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500 border border-slate-200">
                      <ShoppingCart size={18} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-slate-900 text-sm">Purchase Order #{order.id}</span>
                        <span className="text-[10px] text-slate-500 font-medium">
                          {new Date(order.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        Ordered by: <strong className="text-slate-800 font-semibold">{order.buyer_name}</strong>
                      </p>
                    </div>
                  </div>

                  {/* Status & Price */}
                  <div className="flex items-center gap-4 self-end sm:self-auto">
                    <div className="text-right">
                      <span className="text-[10px] text-slate-500 block">Total Order Cost</span>
                      <span className="text-base font-extrabold text-slate-900">
                        {formatDisplayPrice(order.total_price)}
                      </span>
                    </div>

                    <span className={`inline-flex items-center gap-1.5 text-[10px] font-extrabold px-3 py-1 rounded-full border ${getStatusColor(order.status)}`}>
                      {getStatusIcon(order.status)}
                      {order.status}
                    </span>

                    {isExpanded ? <ChevronUp size={16} className="text-slate-550" /> : <ChevronDown size={16} className="text-slate-550" />}
                  </div>
                </div>

                {/* Details list */}
                {isExpanded && (
                  <div className="px-6 pb-6 pt-2 border-t border-slate-100 space-y-5 animate-slide-in">
                    {/* Remarks and Quotation ID */}
                    <div className="flex flex-col sm:flex-row gap-4">
                      {order.remarks && (
                        <div className="flex-1 bg-slate-50 border border-slate-200 p-4 rounded-xl flex items-start gap-2 text-xs">
                          <MessageSquare className="text-primary-600 shrink-0 mt-0.5" size={14} />
                          <div>
                            <span className="font-bold text-slate-800 block mb-0.5">Shipping/Fulfillment Remarks</span>
                            <span className="text-slate-600">{order.remarks}</span>
                          </div>
                        </div>
                      )}
                      {order.quotation_id && (
                        <div className="shrink-0 bg-slate-50 border border-slate-200 p-4 rounded-xl flex flex-col justify-center items-center text-center px-6">
                          <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Associated RFQ</span>
                          <span className="text-sm font-extrabold text-slate-900 mt-1">RFQ Reference #{order.quotation_id}</span>
                        </div>
                      )}
                    </div>

                    {/* Order items table */}
                    <div className="space-y-3">
                      <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Purchase Items list</h4>
                      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[10px] font-bold">
                              <th className="px-4 py-3">Compound Name</th>
                              <th className="px-4 py-3 text-right">Registered Quantity</th>
                              <th className="px-4 py-3 text-right">Packaging Unit</th>
                              <th className="px-4 py-3 text-right">Price per Base Unit</th>
                              <th className="px-4 py-3 text-right">Item Total</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-slate-700">
                            {order.items.map((item) => (
                              <tr key={item.id}>
                                <td className="px-4 py-3.5">
                                  <div>
                                    <span className="font-semibold text-slate-900 block">{item.product_name}</span>
                                    <span className="font-mono text-[9px] text-slate-400">{item.product_sku}</span>
                                  </div>
                                </td>
                                <td className="px-4 py-3.5 text-right font-mono font-medium">
                                  {formatDisplayQuantity(item.quantity_in_base_unit)}
                                </td>
                                <td className="px-4 py-3.5 text-right uppercase text-slate-500 font-semibold">
                                  {item.unit_at_order}
                                </td>
                                <td className="px-4 py-3.5 text-right font-mono text-slate-500">
                                  {formatDisplayPrice(item.price_per_base_unit_at_order)}
                                </td>
                                <td className="px-4 py-3.5 text-right font-mono font-bold text-slate-900">
                                  {formatDisplayPrice(item.calculated_item_price)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Admin modifiers panel */}
                    {isAdmin && (
                      <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
                        <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                          Admin Operations: Update Fulfillment Pipeline
                        </span>
                        
                        <div className="flex items-center gap-3">
                          {isProcessing && (
                            <div className="flex items-center gap-1.5 text-xs text-slate-500">
                              <Loader className="animate-spin text-primary-500" size={14} />
                              Updating status...
                            </div>
                          )}
                          {!isProcessing && (
                            <select
                              value={order.status}
                              onChange={(e) => handleStatusUpdate(order.id, e.target.value)}
                              className="bg-white border border-slate-250 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-primary-500"
                            >
                              <option value="PENDING">PENDING</option>
                              <option value="APPROVED">APPROVED</option>
                              <option value="PROCESSING">PROCESSING</option>
                              <option value="SHIPPED">SHIPPED</option>
                              <option value="DELIVERED">DELIVERED</option>
                              <option value="REJECTED">REJECTED</option>
                              <option value="CANCELLED">CANCELLED</option>
                            </select>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* 6. BUYER DIRECT PURCHASE MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-start justify-center p-4 md:py-12">
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setModalOpen(false)} />

          <div className="relative z-10 bg-white border border-slate-200 rounded-3xl max-w-2xl w-full p-6 md:p-8 shadow-2xl animate-slide-in">
            {/* Header */}
            <div className="flex justify-between items-center pb-4 border-b border-slate-200">
              <div className="flex items-center gap-2 text-slate-900">
                <ShoppingCart className="text-primary-600" size={18} />
                <h3 className="text-base font-extrabold">Compile Direct Sourcing Order</h3>
              </div>
              <button onClick={() => setModalOpen(false)} className="text-slate-500 hover:text-slate-950 cursor-pointer">
                <X size={18} />
              </button>
            </div>

            {/* Direct Items builder */}
            <div className="space-y-4 mt-6">
              {directItems.length === 0 ? (
                <div className="py-8 text-center text-slate-500 text-xs">
                  Click 'Add Item' below to construct your sourcing order.
                </div>
              ) : (
                <div className="space-y-3.5 max-h-[40vh] overflow-y-auto pr-1">
                  {directItems.map((item, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-12 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 items-end animate-slide-in"
                    >
                      {/* Product Selector */}
                      <div className="col-span-6 space-y-1">
                        <label className="text-[9px] text-slate-500 font-semibold uppercase">Pharmaceutical Product</label>
                        <select
                          value={item.product_id}
                          onChange={(e) => updateDirectItem(idx, 'product_id', e.target.value)}
                          className="w-full bg-white border border-slate-250 rounded-lg px-2.5 py-2 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-primary-500"
                        >
                          {products.map(p => (
                            <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>
                          ))}
                        </select>
                      </div>

                      {/* Quantity Input */}
                      <div className="col-span-3 space-y-1">
                        <label className="text-[9px] text-slate-500 font-semibold uppercase">Quantity</label>
                        <input
                          type="number"
                          step="any"
                          value={item.quantity}
                          onChange={(e) => updateDirectItem(idx, 'quantity', e.target.value)}
                          className="w-full bg-white border border-slate-250 rounded-lg px-2 py-2 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-primary-500"
                        />
                      </div>

                      {/* Unit Selector */}
                      <div className="col-span-2 space-y-1">
                        <label className="text-[9px] text-slate-500 font-semibold uppercase">Unit</label>
                        <select
                          value={item.unit}
                          onChange={(e) => updateDirectItem(idx, 'unit', e.target.value)}
                          className="w-full bg-white border border-slate-250 rounded-lg px-2 py-2 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-primary-500"
                        >
                          {item.product?.dimension_type === 'weight' && (
                            <>
                              <option value="g">g</option>
                              <option value="kg">kg</option>
                            </>
                          )}
                          {item.product?.dimension_type === 'volume' && (
                            <>
                              <option value="mL">mL</option>
                              <option value="L">L</option>
                            </>
                          )}
                          {item.product?.dimension_type === 'count' && (
                            <option value="item">item</option>
                          )}
                        </select>
                      </div>

                      {/* Delete */}
                      <div className="col-span-1 text-right mb-1">
                        <button
                          onClick={() => removeDirectItemRow(idx)}
                          className="text-rose-600 hover:text-rose-700 p-1.5 hover:bg-slate-100 rounded-lg cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Add item CTA */}
              <button
                onClick={addDirectItemRow}
                className="w-full py-2.5 rounded-xl border border-dashed border-slate-300 hover:border-slate-400 text-xs font-semibold text-slate-500 hover:text-slate-700 transition-colors flex items-center justify-center gap-1.5 bg-white cursor-pointer"
              >
                <Plus size={14} />
                Add Sourcing Item
              </button>

              {/* Remarks */}
              <div className="space-y-1.5 mt-4">
                <label className="text-[10px] text-slate-550 font-semibold">Special Delivery / Packaging Instructions</label>
                <textarea
                  rows={2}
                  placeholder="Enter specific logistics details, e.g. cold chain delivery requirements..."
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="w-full bg-white border border-slate-250 rounded-xl p-3 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-primary-500 resize-none"
                />
              </div>

              {/* Form Actions */}
              <div className="pt-6 border-t border-slate-200 flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={submitDirectOrder}
                  className="px-5 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-500 text-xs font-bold text-white shadow-lg shadow-primary-500/10 cursor-pointer"
                >
                  Execute Purchase Order
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
