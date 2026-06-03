import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { dashboardService } from '../services/api';
import { useToast } from '../context/ToastContext';
import { formatDisplayPrice, formatDisplayQuantity } from '../utils/conversion';
import {
  IndianRupee,
  Package,
  FileText,
  ShoppingCart,
  Users,
  AlertCircle,
  TrendingUp,
  ArrowRight,
  ShieldAlert,
  Loader
} from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Dashboard() {
  const { user, isAdmin, isSeller, isBuyer } = useAuth();
  const { showToast } = useToast();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const data = await dashboardService.getStats();
        setStats(data.stats);
      } catch (error) {
        console.error('Error fetching dashboard stats:', error);
        showToast('Failed to load dashboard statistics', 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [showToast]);

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-slate-400">
          <Loader className="animate-spin text-primary-500 h-8 w-8" />
          <span className="text-sm">Compiling workspace stats...</span>
        </div>
      </div>
    );
  }

  // Define stats blocks depending on roles
  return (
    <div className="space-y-8 animate-slide-in">
      {/* 1. Welcoming Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-slate-200 p-6 rounded-2xl shadow-sm">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Hello, {user?.username}
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Welcome to your AasaMedChem portal. Here is a summary of active operations.
          </p>
        </div>
        <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 px-4 py-2 rounded-xl shrink-0">
          <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-semibold text-emerald-700">Live DB Connected</span>
        </div>
      </div>

      {/* 2. STATS GRID DISPLAY */}
      {/* ADMIN STATS */}
      {isAdmin && stats && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Stat Item */}
            <div className="bg-white border border-slate-200 p-6 rounded-2xl flex items-center justify-between hover:border-slate-300 shadow-sm transition-all duration-200">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Gross Sales Revenue</p>
                <h3 className="text-2xl font-extrabold text-slate-900">{formatDisplayPrice(stats.salesRevenue)}</h3>
              </div>
              <div className="h-12 w-12 rounded-xl bg-primary-50 border border-primary-100 flex items-center justify-center text-primary-600">
                <IndianRupee size={22} />
              </div>
            </div>

            <div className="bg-white border border-slate-200 p-6 rounded-2xl flex items-center justify-between hover:border-slate-300 shadow-sm transition-all duration-200">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Active Products</p>
                <h3 className="text-2xl font-extrabold text-slate-900">{stats.totalProducts}</h3>
              </div>
              <div className="h-12 w-12 rounded-xl bg-violet-50 border border-violet-100 flex items-center justify-center text-violet-600">
                <Package size={22} />
              </div>
            </div>

            <div className="bg-white border border-slate-200 p-6 rounded-2xl flex items-center justify-between hover:border-slate-300 shadow-sm transition-all duration-200">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Registered Users</p>
                <h3 className="text-2xl font-extrabold text-slate-900">{stats.totalUsers}</h3>
              </div>
              <div className="h-12 w-12 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600">
                <Users size={22} />
              </div>
            </div>

            <div className="bg-white border border-slate-200 p-6 rounded-2xl flex items-center justify-between hover:border-slate-300 shadow-sm transition-all duration-200">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Quotations Submitted</p>
                <h3 className="text-2xl font-extrabold text-slate-900">{stats.totalQuotations}</h3>
              </div>
              <div className="h-12 w-12 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600">
                <FileText size={22} />
              </div>
            </div>
          </div>

          {/* Critical Alerts Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <FileText className="text-amber-600 h-4 w-4" />
                  Pending Quotations Approval
                </h3>
                <span className="px-2 py-0.5 rounded-lg text-xs font-extrabold bg-amber-50 border border-amber-200 text-amber-700">
                  {stats.pendingQuotations} RFQs
                </span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                There are currently {stats.pendingQuotations} quotations requiring review. Evaluate chemical unit pricing, verify packaging parameters, and approve/reject to clear the pipeline.
              </p>
              <Link to="/quotations" className="text-xs text-primary-600 hover:text-primary-500 font-bold inline-flex items-center gap-1">
                View RFQs List <ArrowRight size={14} />
              </Link>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <ShoppingCart className="text-sky-650 h-4 w-4" />
                  Pending Orders Processing
                </h3>
                <span className="px-2 py-0.5 rounded-lg text-xs font-extrabold bg-sky-50 border border-sky-200 text-sky-700">
                  {stats.pendingOrders} Orders
                </span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                There are {stats.pendingOrders} incoming orders currently pending processing. Complete logistics packaging, check inventory reserves, and dispatch tracking details.
              </p>
              <Link to="/orders" className="text-xs text-primary-600 hover:text-primary-500 font-bold inline-flex items-center gap-1">
                Manage Orders <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* SELLER STATS */}
      {isSeller && stats && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-200 p-6 rounded-2xl flex items-center justify-between hover:border-slate-300 shadow-sm transition-all duration-200">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">My Sales Revenue</p>
                <h3 className="text-2xl font-extrabold text-slate-900">{formatDisplayPrice(stats.salesRevenue)}</h3>
              </div>
              <div className="h-12 w-12 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
                <IndianRupee size={22} />
              </div>
            </div>

            <div className="bg-white border border-slate-200 p-6 rounded-2xl flex items-center justify-between hover:border-slate-300 shadow-sm transition-all duration-200">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Catalog Products</p>
                <h3 className="text-2xl font-extrabold text-slate-900">{stats.totalProducts}</h3>
              </div>
              <div className="h-12 w-12 rounded-xl bg-primary-50 border border-primary-100 flex items-center justify-center text-primary-600">
                <Package size={22} />
              </div>
            </div>

            <div className="bg-white border border-slate-200 p-6 rounded-2xl flex items-center justify-between hover:border-slate-300 shadow-sm transition-all duration-200">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Inventory Stock</p>
                <h3 className="text-2xl font-extrabold text-slate-900">{formatDisplayQuantity(stats.totalInventory)} <span className="text-xs text-slate-400">units</span></h3>
              </div>
              <div className="h-12 w-12 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600">
                <TrendingUp size={22} />
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-slate-900">Products Catalog & Stock Control</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Add new APIs/Chemical compounds, regulate packaging quantities, and inspect buyer order patterns.
              </p>
            </div>
            <div className="flex gap-3">
              <Link to="/inventory" className="px-4 py-2 bg-primary-600 hover:bg-primary-500 text-white rounded-xl text-xs font-semibold transition-all duration-200">
                Manage Stock
              </Link>
              <Link to="/products" className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold transition-all duration-200 shadow-sm">
                View Catalog
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* BUYER STATS */}
      {isBuyer && stats && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-200 p-6 rounded-2xl flex items-center justify-between hover:border-slate-300 shadow-sm transition-all duration-200">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Sourcing Spent</p>
                <h3 className="text-2xl font-extrabold text-slate-900">{formatDisplayPrice(stats.totalSpent)}</h3>
              </div>
              <div className="h-12 w-12 rounded-xl bg-primary-50 border border-primary-100 flex items-center justify-center text-primary-600">
                <IndianRupee size={22} />
              </div>
            </div>

            <div className="bg-white border border-slate-200 p-6 rounded-2xl flex items-center justify-between hover:border-slate-300 shadow-sm transition-all duration-200">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Orders Placed</p>
                <h3 className="text-2xl font-extrabold text-slate-900">{stats.totalOrders}</h3>
              </div>
              <div className="h-12 w-12 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
                <ShoppingCart size={22} />
              </div>
            </div>

            <div className="bg-white border border-slate-200 p-6 rounded-2xl flex items-center justify-between hover:border-slate-300 shadow-sm transition-all duration-200">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Quotations Sent</p>
                <h3 className="text-2xl font-extrabold text-slate-900">{stats.totalQuotations}</h3>
              </div>
              <div className="h-12 w-12 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600">
                <FileText size={22} />
              </div>
            </div>
          </div>

          {/* Quick Shortcuts */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between h-44 shadow-sm">
              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-2">Need a Sourcing Price Quote?</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Request custom quantities (kg, L, count) from AasaMedChem vendors. The administrative staff will return optimized prices for bulk volumes.
                </p>
              </div>
              <Link to="/products" className="text-xs text-primary-600 hover:text-primary-500 font-bold inline-flex items-center gap-1 mt-4">
                Explore Catalog & Request Quote <ArrowRight size={14} />
              </Link>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between h-44 shadow-sm">
              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-2">Check Order Fulfillment</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Monitor order statuses (PENDING, APPROVED, SHIPPED, DELIVERED) and review historical invoices.
                </p>
              </div>
              <Link to="/orders" className="text-xs text-primary-600 hover:text-primary-500 font-bold inline-flex items-center gap-1 mt-4">
                Open Orders Tracker <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
