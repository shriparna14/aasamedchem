import React, { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Big from 'big.js';
import {
  LayoutDashboard,
  Pill,
  Package,
  FileText,
  ShoppingCart,
  Users,
  LogOut,
  Menu,
  X,
  User as UserIcon,
  Activity,
  Calculator
} from 'lucide-react';

export default function DashboardLayout() {
  const { user, logout, isAdmin, isSeller, isBuyer } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Sourcing Converter Widget States
  const [calcOpen, setCalcOpen] = useState(false);
  const [calcType, setCalcType] = useState('weight'); // 'weight' | 'volume'
  const [calcValue, setCalcValue] = useState('1');
  const [calcUnit, setCalcUnit] = useState('kg');

  const handleCalcTypeChange = (type) => {
    setCalcType(type);
    setCalcUnit(type === 'weight' ? 'kg' : 'L');
  };

  const getConversions = () => {
    if (!calcValue || isNaN(calcValue)) return [];
    try {
      const val = new Big(calcValue);
      if (calcType === 'weight') {
        let baseG; // base in grams
        if (calcUnit === 'kg') baseG = val.times(1000);
        else if (calcUnit === 'g') baseG = val;
        else if (calcUnit === 'mg') baseG = val.div(1000);

        return [
          { unit: 'mg', value: baseG.times(1000).toString(), label: 'Milligrams (mg)' },
          { unit: 'g', value: baseG.toString(), label: 'Grams (g)' },
          { unit: 'kg', value: baseG.div(1000).toString(), label: 'Kilograms (kg)' }
        ].filter(item => item.unit !== calcUnit);
      } else {
        let baseML; // base in mL
        if (calcUnit === 'L') baseML = val.times(1000);
        else if (calcUnit === 'mL') baseML = val;
        else if (calcUnit === 'gal') baseML = val.times(3785.41);

        return [
          { unit: 'mL', value: baseML.toString(), label: 'Milliliters (mL)' },
          { unit: 'L', value: baseML.div(1000).toString(), label: 'Liters (L)' },
          { unit: 'gal', value: baseML.div(3785.41).toFixed(4), label: 'Gallons (gal)' }
        ].filter(item => item.unit !== calcUnit);
      }
    } catch (e) {
      return [];
    }
  };

  const handleLogout = () => {
    logout();
    showToast('Logged out successfully', 'success');
    navigate('/login');
  };

  // Define sidebar navigation links based on user role
  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, show: true },
    { name: 'Products Catalog', href: '/products', icon: Pill, show: true },
    { name: 'Inventory Control', href: '/inventory', icon: Package, show: isAdmin || isSeller },
    { name: 'Quotation RFQs', href: '/quotations', icon: FileText, show: true },
    { name: 'Orders Tracker', href: '/orders', icon: ShoppingCart, show: true },
    { name: 'User Management', href: '/users', icon: Users, show: isAdmin },
  ];

  const activeLinkClass = 'bg-primary-600 text-white shadow-md shadow-primary-500/25';
  const inactiveLinkClass = 'text-slate-600 hover:text-slate-900 hover:bg-slate-100';

  return (
    <div className="h-screen w-screen overflow-hidden bg-slate-50 text-slate-800 flex">
      {/* 1. Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 border-r border-slate-200 bg-white shrink-0 h-full">
        {/* Brand Header */}
        <div className="h-16 flex items-center px-6 border-b border-slate-200 bg-slate-50/50">
          <img src="/aasamedlogo.png" alt="AasaMedChem Logo" className="h-7 w-auto object-contain" />
        </div>

        {/* User Mini Profile */}
        <div className="p-5 border-b border-slate-200/60 flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center border border-slate-200 text-primary-600">
            <UserIcon size={20} />
          </div>
          <div className="overflow-hidden">
            <h4 className="text-sm font-semibold truncate text-slate-900">{user?.username}</h4>
            <span className={`inline-block text-[10px] font-extrabold px-2 py-0.5 rounded-full mt-1 border
              ${isAdmin ? 'bg-rose-50 border-rose-200 text-rose-600' : ''}
              ${isSeller ? 'bg-amber-50 border-amber-200 text-amber-600' : ''}
              ${isBuyer ? 'bg-emerald-50 border-emerald-200 text-emerald-600' : ''}
            `}>
              {user?.role}
            </span>
          </div>
        </div>

        {/* Nav Navigation */}
        <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
          {navigation
            .filter((item) => item.show)
            .map((item) => {
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-xl transition-all duration-250 ${
                    isActive ? activeLinkClass : inactiveLinkClass
                  }`}
                >
                  <item.icon className="h-5 w-5" />
                  {item.name}
                </Link>
              );
            })}

          {/* Collapsible Sourcing Converter Widget */}
          <div className="mt-8 pt-6 border-t border-slate-200/80">
            <button
              onClick={() => setCalcOpen(!calcOpen)}
              className="w-full flex items-center justify-between px-3 py-2 text-[10px] font-bold text-slate-500 hover:text-slate-850 uppercase tracking-wider transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Calculator size={13} className="text-primary-600" />
                Sourcing Converter
              </span>
              <span className="text-[9px] lowercase text-slate-400">{calcOpen ? 'hide' : 'show'}</span>
            </button>

            {calcOpen && (
              <div className="mt-3 p-3.5 rounded-2xl bg-indigo-50/40 border border-indigo-100/60 space-y-3.5 text-xs text-slate-700">
                {/* Weight/Volume toggle tabs */}
                <div className="grid grid-cols-2 gap-1.5 p-0.5 rounded-lg bg-slate-100 border border-slate-200">
                  <button
                    onClick={() => handleCalcTypeChange('weight')}
                    className={`py-1 rounded-md text-[10px] font-bold text-center transition-all cursor-pointer ${
                      calcType === 'weight' ? 'bg-primary-600 text-white' : 'text-slate-600 hover:text-slate-800'
                    }`}
                  >
                    Weight
                  </button>
                  <button
                    onClick={() => handleCalcTypeChange('volume')}
                    className={`py-1 rounded-md text-[10px] font-bold text-center transition-all cursor-pointer ${
                      calcType === 'volume' ? 'bg-primary-600 text-white' : 'text-slate-600 hover:text-slate-800'
                    }`}
                  >
                    Volume
                  </button>
                </div>

                {/* Inputs Row */}
                <div className="grid grid-cols-12 gap-2">
                  <input
                    type="number"
                    step="any"
                    value={calcValue}
                    onChange={(e) => setCalcValue(e.target.value)}
                    className="col-span-7 bg-white border border-slate-250 rounded-lg px-2 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                  />
                  <select
                    value={calcUnit}
                    onChange={(e) => setCalcUnit(e.target.value)}
                    className="col-span-5 bg-white border border-slate-250 rounded-lg px-1 py-1.5 text-[11px] text-slate-800 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                  >
                    {calcType === 'weight' ? (
                      <>
                        <option value="mg">mg</option>
                        <option value="g">g</option>
                        <option value="kg">kg</option>
                      </>
                    ) : (
                      <>
                        <option value="mL">mL</option>
                        <option value="L">L</option>
                        <option value="gal">gal</option>
                      </>
                    )}
                  </select>
                </div>

                {/* Conversion equivalencies results list */}
                <div className="space-y-2 pt-2 border-t border-indigo-100/50">
                  {getConversions().map((item, idx) => (
                    <div key={idx} className="flex justify-between items-baseline py-0.5">
                      <span className="text-[10px] text-slate-500 font-semibold">{item.label}</span>
                      <span className="font-mono text-[11px] font-bold text-slate-800 max-w-[120px] truncate" title={item.value}>
                        {item.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </nav>

        {/* Footer Logout */}
        <div className="p-4 border-t border-slate-200/80 bg-slate-50/50">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-xl text-rose-600 hover:text-rose-700 hover:bg-rose-50 border border-transparent hover:border-rose-100 transition-all duration-200 cursor-pointer"
          >
            <LogOut className="h-5 w-5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative flex flex-col w-64 max-w-xs bg-white border-r border-slate-200 animate-slide-right h-full">
            <div className="h-16 flex items-center justify-between px-6 border-b border-slate-200 bg-slate-50/50">
              <img src="/aasamedlogo.png" alt="AasaMedChem Logo" className="h-7 w-auto object-contain" />
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="text-slate-500 hover:text-slate-900"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-5 border-b border-slate-200 flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center text-primary-600 border border-slate-200">
                <UserIcon size={20} />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-slate-900">{user?.username}</h4>
                <span className="text-[10px] text-slate-500 uppercase tracking-widest">{user?.role}</span>
              </div>
            </div>

            <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
              {navigation
                .filter((item) => item.show)
                .map((item) => {
                  const isActive = location.pathname === item.href;
                  return (
                    <Link
                      key={item.name}
                      to={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-xl transition-all duration-200 ${
                        isActive ? activeLinkClass : inactiveLinkClass
                      }`}
                    >
                      <item.icon className="h-5 w-5" />
                      {item.name}
                    </Link>
                  );
                })}
            </nav>

            <div className="p-4 border-t border-slate-200 bg-slate-50/50">
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-xl text-rose-600 hover:bg-rose-50 cursor-pointer"
              >
                <LogOut className="h-5 w-5" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* 2. Main content area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile Header Bar */}
        <header className="h-16 flex items-center justify-between px-6 border-b border-slate-200 bg-white sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 -ml-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            >
              <Menu size={20} />
            </button>
            <h2 className="text-base font-bold text-slate-800 md:block hidden">
              {navigation.find((item) => item.href === location.pathname)?.name || 'AasaMedChem'}
            </h2>
            <h2 className="text-base font-bold text-slate-800 md:hidden">
              AasaMedChem
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right md:block hidden">
              <p className="text-xs text-slate-500 font-medium">B2B Pharmaceutical System</p>
            </div>
            <div className="h-8 w-px bg-slate-200 md:block hidden" />
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center text-primary-600 border border-slate-200">
                <UserIcon size={16} />
              </div>
              <span className="text-xs font-semibold text-slate-700 md:block hidden">{user?.email}</span>
            </div>
          </div>
        </header>

        {/* Page Content viewport */}
        <main className="flex-1 overflow-y-auto bg-slate-50 p-6 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
