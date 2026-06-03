import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Activity, ShieldCheck, Scale, Award, ArrowRight } from 'lucide-react';

export default function Home() {
  const { isAuthenticated, user } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col justify-between relative overflow-hidden">
      {/* Decorative Glow Dots */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-primary-500/5 rounded-full blur-[120px]" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-sky-500/5 rounded-full blur-[120px]" />

      {/* 1. Navbar */}
      <nav className="h-20 max-w-7xl w-full mx-auto px-6 md:px-12 flex items-center justify-between border-b border-slate-200 z-10">
        <div className="flex items-center">
          <img src="/aasamedlogo.png" alt="AasaMedChem Logo" className="h-8 w-auto object-contain" />
        </div>
        <div className="flex items-center gap-4">
          {isAuthenticated ? (
            <Link
              to="/dashboard"
              className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-primary-600 hover:bg-primary-500 text-white shadow-lg shadow-primary-500/20 transition-all duration-200"
            >
              Enter Dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="text-sm font-semibold text-slate-600 hover:text-slate-900 transition-colors">
                Sign In
              </Link>
              <Link
                to="/register"
                className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-white hover:bg-slate-50 text-slate-700 border border-slate-250 transition-all duration-200 shadow-sm"
              >
                Register Account
              </Link>
            </>
          )}
        </div>
      </nav>

      {/* 2. Hero Section */}
      <main className="max-w-7xl w-full mx-auto px-6 md:px-12 py-16 md:py-24 z-10 flex-1 flex flex-col justify-center">
        <div className="max-w-3xl space-y-8">
          {/* Tag */}
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-primary-200 bg-primary-50 text-primary-700 text-xs font-semibold">
            <span className="h-1.5 w-1.5 rounded-full bg-primary-500 animate-ping" />
            B2B Pharmaceutical System
          </div>

          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight leading-tight text-slate-900">
            Seamless{' '}
            <span className="bg-gradient-to-r from-primary-600 via-sky-600 to-indigo-600 bg-clip-text text-transparent">
              Precision Pharma
            </span>{' '}
            Inventory & Orders
          </h1>

          <p className="text-slate-500 text-base md:text-lg leading-relaxed max-w-2xl">
            AasaMedChem provides high-precision B2B tools to simplify chemical sourcing, inventory tracking,
            and custom RFQ/order pipelines. Integrated unit calculations and role-tailored workspaces built for pharma standards.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-4">
            {isAuthenticated ? (
              <div className="space-y-3">
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl font-semibold bg-primary-600 hover:bg-primary-500 text-white shadow-xl shadow-primary-500/20 transition-all duration-200 group"
                >
                  Go to Workspace
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Link>
                <p className="text-xs text-slate-500 font-medium">Logged in as {user?.username} ({user?.role})</p>
              </div>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl font-semibold bg-primary-600 hover:bg-primary-500 text-white shadow-xl shadow-primary-500/20 transition-all duration-200 group"
              >
                Access Sourcing Portal
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            )}
          </div>
        </div>

        {/* Feature Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-16 md:mt-24">
          <div className="p-6 rounded-2xl border border-slate-200 bg-white shadow-sm hover:border-slate-300 transition-colors">
            <div className="h-10 w-10 rounded-xl bg-primary-50 border border-primary-100 flex items-center justify-center text-primary-600 mb-4">
              <Scale size={20} />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-2">High Precision Arithmetic</h3>
            <p className="text-slate-500 text-sm leading-relaxed">
              Precision calculations utilizing 10-decimal `NUMERIC` scales. Supports seamless weight (g/kg), volume (mL/L), and counting conversions.
            </p>
          </div>

          <div className="p-6 rounded-2xl border border-slate-200 bg-white shadow-sm hover:border-slate-300 transition-colors">
            <div className="h-10 w-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 mb-4">
              <Award size={20} />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-2">Quotation RFQ Flow</h3>
            <p className="text-slate-500 text-sm leading-relaxed">
              Flexible quotation engine. Buyers select products and custom packaging units, and administrators review, approve, or negotiate bids.
            </p>
          </div>

          <div className="p-6 rounded-2xl border border-slate-200 bg-white shadow-sm hover:border-slate-300 transition-colors">
            <div className="h-10 w-10 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 mb-4">
              <ShieldCheck size={20} />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-2">Role Access Control</h3>
            <p className="text-slate-500 text-sm leading-relaxed">
              Secure workspaces partitioned for AasaMedChem Admins, Sellers, and Sourcing Buyers with independent dashboards and actions.
            </p>
          </div>
        </div>
      </main>

      {/* 3. Footer */}
      <footer className="h-20 border-t border-slate-200 flex items-center justify-center z-10 px-6">
        <p className="text-slate-500 text-xs">
          &copy; {new Date().getFullYear()} AasaMedChem Pharmaceutical Co. All rights reserved.
        </p>
      </footer>
    </div>
  );
}
