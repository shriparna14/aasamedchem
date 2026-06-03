import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { productService, dashboardService } from '../services/api';
import { formatDisplayPrice, formatDisplayQuantity } from '../utils/conversion';
import { useForm } from 'react-hook-form';
import { Plus, Edit2, Trash2, X, PlusCircle, AlertCircle, RefreshCw, Loader } from 'lucide-react';
import Big from 'big.js';

export default function Inventory() {
  const { user, isAdmin } = useAuth();
  const { showToast } = useToast();

  const [products, setProducts] = useState([]);
  const [sellers, setSellers] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  // Forms
  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm();
  
  const selectedDimension = watch('dimension_type');

  // Trigger unit adjustment when dimension type changes
  useEffect(() => {
    if (selectedDimension === 'weight') {
      setValue('base_unit', 'g');
    } else if (selectedDimension === 'volume') {
      setValue('base_unit', 'mL');
    } else if (selectedDimension === 'count') {
      setValue('base_unit', 'item');
    }
  }, [selectedDimension, setValue]);

  const loadData = async () => {
    setLoading(true);
    try {
      // Load products (filtered by current seller inside API, or all for admin)
      const queryParams = isAdmin ? {} : { seller_id: user.id };
      const prodData = await productService.getAll({ ...queryParams, limit: 100 });
      setProducts(prodData.products);

      // If Admin, load users list to find sellers for assignment
      if (isAdmin) {
        const usersData = await dashboardService.getUsers();
        setSellers(usersData.users.filter(u => u.role === 'SELLER'));
      }
    } catch (error) {
      console.error('Error fetching inventory details:', error);
      showToast('Error loading inventory products', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openAddModal = () => {
    setEditingProduct(null);
    reset({
      sku: '',
      name: '',
      cas_number: '',
      description: '',
      category: 'API',
      dimension_type: 'weight',
      base_unit: 'g',
      price_per_base_unit: '',
      inventory_quantity: '',
      status: 'ACTIVE',
      seller_id: ''
    });
    setModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    reset({
      sku: product.sku,
      name: product.name,
      cas_number: product.cas_number,
      description: product.description,
      category: product.category,
      dimension_type: product.dimension_type,
      base_unit: product.base_unit,
      price_per_base_unit: new Big(product.price_per_base_unit).toFixed(6), // show reasonable decimal length in edit
      inventory_quantity: new Big(product.inventory_quantity).toFixed(2),
      status: product.status,
      seller_id: product.seller_id
    });
    setModalOpen(true);
  };

  const onSubmit = async (data) => {
    try {
      const payload = {
        ...data,
        price_per_base_unit: parseFloat(data.price_per_base_unit),
        inventory_quantity: parseFloat(data.inventory_quantity)
      };

      if (editingProduct) {
        await productService.update(editingProduct.id, payload);
        showToast('Product updated successfully', 'success');
      } else {
        await productService.create(payload);
        showToast('Product created successfully', 'success');
      }
      setModalOpen(false);
      loadData();
    } catch (error) {
      console.error('Save product error:', error);
      showToast(error.response?.data?.message || 'Error saving product', 'error');
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete product "${name}"?`)) return;
    
    try {
      await productService.delete(id);
      showToast('Product deleted from inventory', 'success');
      loadData();
    } catch (error) {
      console.error('Delete product error:', error);
      showToast(error.response?.data?.message || 'Error deleting product', 'error');
    }
  };

  return (
    <div className="space-y-6 animate-slide-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Inventory Control</h1>
          <p className="text-slate-500 text-xs mt-1">
            Manage pharmaceutical stock volumes, modify base prices, and update chemical registry details.
          </p>
        </div>
        <button
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-primary-600 hover:bg-primary-500 text-xs font-bold text-white shadow-lg shadow-primary-500/20 transition-all duration-200 cursor-pointer"
        >
          <Plus size={16} />
          Register New Product
        </button>
      </div>

      {/* Main Stock Table */}
      {loading ? (
        <div className="h-[40vh] flex items-center justify-center">
          <Loader className="animate-spin text-primary-500 h-8 w-8" />
        </div>
      ) : products.length === 0 ? (
        <div className="h-[30vh] border border-slate-200 border-dashed rounded-2xl flex flex-col items-center justify-center text-slate-400 gap-2 bg-white shadow-sm">
          <AlertCircle size={28} className="text-slate-400" />
          <p className="text-sm font-medium">No products in inventory registry.</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 shadow-sm rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[10px] uppercase font-bold tracking-wider">
                  <th className="px-6 py-4">SKU / Product</th>
                  <th className="px-6 py-4">CAS Number</th>
                  <th className="px-6 py-4">Category</th>
                  <th className="px-6 py-4">Dimension</th>
                  <th className="px-6 py-4">Base Unit Price</th>
                  <th className="px-6 py-4">Inventory Quantity</th>
                  <th className="px-6 py-4">Status</th>
                  {isAdmin && <th className="px-6 py-4">Seller Owner</th>}
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {products.map((prod) => (
                  <tr key={prod.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <div>
                        <span className="font-extrabold text-slate-900 block text-xs">{prod.name}</span>
                        <span className="font-mono text-[9px] text-slate-400 mt-0.5 block">{prod.sku}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-mono text-[11px] text-primary-600 font-bold">{prod.cas_number}</td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-slate-100 text-slate-600">
                        {prod.category}
                      </span>
                    </td>
                    <td className="px-6 py-4 capitalize font-medium">{prod.dimension_type}</td>
                    <td className="px-6 py-4">
                      <span className="font-bold text-slate-900">{formatDisplayPrice(prod.price_per_base_unit)}</span>
                      <span className="text-[10px] text-slate-500"> / {prod.base_unit}</span>
                    </td>
                    <td className="px-6 py-4 font-mono">
                      <span className="font-bold text-slate-850">{formatDisplayQuantity(prod.inventory_quantity)}</span>
                      <span className="text-[10px] text-slate-500 ml-1">{prod.base_unit}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-block text-[9px] font-extrabold px-2.5 py-0.5 rounded-full border uppercase tracking-wide ${
                        prod.status === 'ACTIVE' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' :
                        prod.status === 'OUT_OF_STOCK' ? 'bg-amber-50 border-amber-200 text-amber-700' :
                        'bg-rose-50 border-rose-200 text-rose-700'
                      }`}>
                        {prod.status === 'OUT_OF_STOCK' ? 'Out of Stock' : prod.status}
                      </span>
                    </td>
                    {isAdmin && (
                      <td className="px-6 py-4 text-xs font-semibold text-slate-500">
                        {prod.seller_name || `ID: ${prod.seller_id}`}
                      </td>
                    )}
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openEditModal(prod)}
                          className="p-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-250 text-slate-650 transition-all shadow-sm cursor-pointer"
                        >
                          <Edit2 size={12} />
                        </button>
                        <button
                          onClick={() => handleDelete(prod.id, prod.name)}
                          className="p-2 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 transition-all shadow-sm cursor-pointer"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. ADD/EDIT PRODUCT MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-start justify-center p-4 md:py-12">
          {/* Backdrop */}
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setModalOpen(false)} />

          {/* Modal Container */}
          <div className="relative z-10 bg-white border border-slate-200 rounded-3xl max-w-lg w-full p-6 md:p-8 shadow-2xl animate-slide-in">
            {/* Header */}
            <div className="flex justify-between items-center pb-4 border-b border-slate-200">
              <h3 className="text-base font-extrabold text-slate-900">
                {editingProduct ? `Edit Inventory Entry: ${editingProduct.sku}` : 'Register New Compound'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-slate-500 hover:text-slate-900 cursor-pointer">
                <X size={18} />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-6">
              <div className="grid grid-cols-2 gap-4">
                {/* SKU */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-semibold text-slate-550">SKU Identifier</label>
                  <input
                    type="text"
                    disabled={!!editingProduct}
                    placeholder="e.g. PH-ACE-001"
                    {...register('sku', { required: 'SKU is required' })}
                    className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500 disabled:opacity-50"
                  />
                  {errors.sku && <p className="text-[10px] text-rose-500 font-semibold">{errors.sku.message}</p>}
                </div>

                {/* CAS */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-semibold text-slate-550">CAS Registry Number</label>
                  <input
                    type="text"
                    placeholder="e.g. 103-90-2"
                    {...register('cas_number', { required: 'CAS is required' })}
                    className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                  />
                  {errors.cas_number && <p className="text-[10px] text-rose-500 font-semibold">{errors.cas_number.message}</p>}
                </div>
              </div>

              {/* Name */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold text-slate-550">Product/Chemical Name</label>
                <input
                  type="text"
                  placeholder="e.g. Acetaminophen USP Powder"
                  {...register('name', { required: 'Product name is required' })}
                  className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                />
                {errors.name && <p className="text-[10px] text-rose-500 font-semibold">{errors.name.message}</p>}
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold text-slate-550">Product Description</label>
                <textarea
                  rows={2}
                  placeholder="Describe material purity, packaging specs, mesh size, etc."
                  {...register('description')}
                  className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500 resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Category */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-semibold text-slate-550">Category Classification</label>
                  <select
                    {...register('category', { required: 'Category is required' })}
                    className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2.5 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500 appearance-none"
                  >
                    <option value="API">API (Active Ingredient)</option>
                    <option value="Solvent">Solvent</option>
                    <option value="Excipient">Excipient</option>
                    <option value="Reagent">Reagent</option>
                  </select>
                </div>

                {/* Dimension Type */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-semibold text-slate-550">Dimension Type</label>
                  <select
                    disabled={!!editingProduct}
                    {...register('dimension_type', { required: 'Dimension is required' })}
                    className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2.5 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500 appearance-none disabled:opacity-50"
                  >
                    <option value="weight">Weight (grams Base)</option>
                    <option value="volume">Volume (milliliters Base)</option>
                    <option value="count">Count (items Base)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Base Unit */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-semibold text-slate-550">Base Unit (ReadOnly)</label>
                  <input
                    type="text"
                    readOnly
                    {...register('base_unit')}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-500 font-bold focus:outline-none"
                  />
                </div>

                {/* Base Price */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-semibold text-slate-550">Price Per Base Unit (₹)</label>
                  <input
                    type="number"
                    step="any"
                    placeholder="e.g. 0.025"
                    {...register('price_per_base_unit', { required: 'Price is required', min: { value: 0, message: 'Price cannot be negative' } })}
                    className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                  />
                  {errors.price_per_base_unit && <p className="text-[10px] text-rose-500 font-semibold">{errors.price_per_base_unit.message}</p>}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Stock Quantity */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-semibold text-slate-550">Registered Stock Quantity</label>
                  <input
                    type="number"
                    step="any"
                    placeholder="e.g. 1500000"
                    {...register('inventory_quantity', { required: 'Stock is required', min: { value: 0, message: 'Stock cannot be negative' } })}
                    className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                  />
                  {errors.inventory_quantity && <p className="text-[10px] text-rose-500 font-semibold">{errors.inventory_quantity.message}</p>}
                </div>

                {/* Seller Assignment for Admins */}
                {isAdmin && (
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-semibold text-slate-550">Assign Seller Owner</label>
                    <select
                      {...register('seller_id', { required: 'Seller assignment is required for admin actions' })}
                      className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2.5 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500 appearance-none"
                    >
                      <option value="">Select Vendor</option>
                      {sellers.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.username} ({s.email})
                        </option>
                      ))}
                    </select>
                    {errors.seller_id && <p className="text-[10px] text-rose-500 font-semibold">{errors.seller_id.message}</p>}
                  </div>
                )}
              </div>

              {/* Product Status Toggle (Only when editing) */}
              {editingProduct && (
                <div className="space-y-1.5">
                  <label className="text-[10px] font-semibold text-slate-550 block">Product Status Override</label>
                  <select
                    {...register('status', { required: 'Status is required' })}
                    className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2.5 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500 appearance-none font-bold"
                  >
                    <option value="ACTIVE">ACTIVE (Auto OUT_OF_STOCK if stock is 0)</option>
                    <option value="DISCONTINUED">DISCONTINUED (Cannot be ordered)</option>
                  </select>
                </div>
              )}

              {/* Submit Buttons */}
              <div className="pt-4 border-t border-slate-200 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-500 text-xs font-bold text-white shadow-lg shadow-primary-500/10 cursor-pointer"
                >
                  {editingProduct ? 'Save Changes' : 'Register Compound'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
