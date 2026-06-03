import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { productService } from '../services/api';
import { useToast } from '../context/ToastContext';
import { formatDisplayPrice, formatDisplayQuantity } from '../utils/conversion';
import { Activity, ShieldCheck, Tag, Scale, ArrowLeft, Loader, Package2, ShieldAlert } from 'lucide-react';

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const data = await productService.getById(id);
        setProduct(data.product);
      } catch (error) {
        console.error('Error fetching product details:', error);
        showToast('Product details not found', 'error');
        navigate('/products');
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [id, navigate, showToast]);

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <Loader className="animate-spin text-primary-500 h-8 w-8" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-slide-in">
      <div>
        <Link
          to="/products"
          className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 transition-colors"
        >
          <ArrowLeft size={14} />
          Back to Catalog
        </Link>
      </div>

      {/* Details Box */}
      <div className="bg-white border border-slate-200 shadow-sm rounded-3xl p-6 md:p-8 grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Left Side: Visual/Icon Panel */}
        <div className="md:col-span-1 border border-slate-200 rounded-2xl bg-slate-50 p-6 flex flex-col items-center justify-center text-center gap-4 min-h-[250px]">
          <div className="h-16 w-16 rounded-2xl bg-primary-50 border border-primary-100 flex items-center justify-center text-primary-600">
            <Activity className="h-8 w-8 animate-pulse" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-700 font-mono tracking-wide">{product.sku}</h3>
            <p className="text-[10px] text-slate-400 mt-1 uppercase tracking-widest">Pharmaceutical Standard</p>
          </div>
        </div>

        {/* Right Side: Info Panel */}
        <div className="md:col-span-2 space-y-6 flex flex-col justify-between">
          <div className="space-y-4">
            {/* Category and Status Tags Row */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-primary-200 bg-primary-50 text-primary-700 text-xs font-bold">
                <Tag size={12} />
                {product.category}
              </div>
              <span className={`inline-flex items-center text-[10px] font-extrabold px-2.5 py-1 rounded-full border uppercase tracking-wide ${
                product.status === 'ACTIVE' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' :
                product.status === 'OUT_OF_STOCK' ? 'bg-amber-50 border-amber-200 text-amber-700' :
                'bg-rose-50 border-rose-200 text-rose-700'
              }`}>
                {product.status === 'OUT_OF_STOCK' ? 'Out of Stock' : product.status}
              </span>
            </div>

            {/* Name & CAS */}
            <div className="space-y-1">
              <h1 className="text-xl md:text-2xl font-extrabold text-slate-900 leading-tight">{product.name}</h1>
              <p className="text-sm text-primary-650 font-bold font-mono">CAS Number: {product.cas_number}</p>
            </div>

            {/* Description */}
            <p className="text-slate-500 text-xs leading-relaxed max-w-lg">
              {product.description || 'No description available for this chemical compound. Standard USP/EP grade pharmaceutical raw material.'}
            </p>
          </div>

          {/* Pricing & Units Specs Grid */}
          <div className="grid grid-cols-2 gap-4 border-t border-slate-200 pt-6">
            <div>
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Price Per Base Unit</span>
              <span className="text-xl font-extrabold text-slate-900 mt-1 block">
                {formatDisplayPrice(product.price_per_base_unit)}
                <span className="text-xs text-slate-500 font-medium ml-1">/ {product.base_unit}</span>
              </span>
            </div>
            <div>
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Dimension Type</span>
              <span className="text-sm font-bold text-slate-800 capitalize mt-2 flex items-center gap-1.5">
                <Scale size={14} className="text-slate-400" />
                {product.dimension_type} ({product.base_unit})
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Sourcing and Inventory specs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Inventory Reservation Card */}
        <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-4 shadow-sm">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
            <Package2 size={16} className="text-primary-600" />
            Inventory Stock Status
          </h3>
          <div className="space-y-2">
            <div className="flex justify-between items-center py-2 border-b border-slate-100">
              <span className="text-xs text-slate-500">Total Registered Quantity</span>
              <span className="text-sm font-extrabold text-slate-800">
                {formatDisplayQuantity(product.inventory_quantity)} {product.base_unit}
              </span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="text-xs text-slate-500">Packaging Type</span>
              <span className="text-xs font-semibold text-slate-700 uppercase">
                {product.dimension_type === 'weight' ? 'Fibre Drum' : product.dimension_type === 'volume' ? 'Carboy Container' : 'Carton Packaging'}
              </span>
            </div>
          </div>
        </div>

        {/* Vendor info */}
        <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-4 shadow-sm">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
            <ShieldCheck size={16} className="text-emerald-600" />
            Verified Vendor
          </h3>
          <div className="space-y-2">
            <div className="flex justify-between items-center py-2 border-b border-slate-100">
              <span className="text-xs text-slate-500">Supplier Name</span>
              <span className="text-xs font-bold text-slate-800">{product.seller_name}</span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="text-xs text-slate-500">Quality Certificate</span>
              <span className="text-[10px] font-extrabold text-emerald-700 px-2 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200">
                GMP CERTIFIED
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
