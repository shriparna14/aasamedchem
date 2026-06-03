import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authService } from '../services/api';
import { Activity, UserPlus, Mail, Lock, User, Shield, ArrowLeft } from 'lucide-react';

export default function Register() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      role: 'BUYER', // Default to buyer
    },
  });

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      const result = await authService.register(data.username, data.email, data.password, data.role);
      login(result.token, result.user);
      showToast(`Welcome, ${result.user.username}! Your account has been registered.`, 'success');
      navigate('/dashboard');
    } catch (error) {
      console.error(error);
      const errMsg = error.response?.data?.message || 'Registration failed. Please try again.';
      showToast(errMsg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex items-center justify-center relative p-6 overflow-hidden">
      {/* Glow effects */}
      <div className="absolute top-[20%] left-[20%] w-[30%] h-[30%] bg-primary-500/5 rounded-full blur-[100px]" />
      <div className="absolute bottom-[20%] right-[20%] w-[30%] h-[30%] bg-sky-500/5 rounded-full blur-[100px]" />

      <div className="max-w-md w-full z-10 space-y-8 bg-white border border-slate-200 p-8 rounded-2xl shadow-xl">
        {/* Brand Header */}
        <div className="text-center space-y-4 flex flex-col items-center">
          <img src="/aasamedlogo.png" alt="AasaMedChem Logo" className="h-10 w-auto object-contain mb-2" />
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">Create Portal Account</h2>
          <p className="text-slate-500 text-xs font-medium">Join AasaMedChem Pharmaceutical B2B network</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Username Input */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Username</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                <User size={16} />
              </span>
              <input
                type="text"
                {...register('username', { required: 'Username is required' })}
                placeholder="enter username"
                className={`w-full bg-white border rounded-xl py-3 pl-11 pr-4 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500 transition-all duration-200
                  ${errors.username ? 'border-rose-500/50' : 'border-slate-250'}`}
              />
            </div>
            {errors.username && (
              <p className="text-xs text-rose-550 font-semibold">{errors.username.message}</p>
            )}
          </div>

          {/* Email Input */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Email Address</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                <Mail size={16} />
              </span>
              <input
                type="email"
                {...register('email', {
                  required: 'Email is required',
                  pattern: {
                    value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                    message: 'Invalid email address',
                  },
                })}
                placeholder="enter email address"
                className={`w-full bg-white border rounded-xl py-3 pl-11 pr-4 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500 transition-all duration-200
                  ${errors.email ? 'border-rose-500/50' : 'border-slate-250'}`}
              />
            </div>
            {errors.email && (
              <p className="text-xs text-rose-550 font-semibold">{errors.email.message}</p>
            )}
          </div>

          {/* Password Input */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Password</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                <Lock size={16} />
              </span>
              <input
                type="password"
                {...register('password', {
                  required: 'Password is required',
                  minLength: { value: 6, message: 'Password must be at least 6 characters' },
                })}
                placeholder="••••••••"
                className={`w-full bg-white border rounded-xl py-3 pl-11 pr-4 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500 transition-all duration-200
                  ${errors.password ? 'border-rose-500/50' : 'border-slate-250'}`}
              />
            </div>
            {errors.password && (
              <p className="text-xs text-rose-550 font-semibold">{errors.password.message}</p>
            )}
          </div>

          {/* Role Selection */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Account Type (Role)</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                <Shield size={16} />
              </span>
              <select
                {...register('role', { required: 'Role is required' })}
                className="w-full bg-white border border-slate-250 rounded-xl py-3 pl-11 pr-4 text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500 transition-all duration-200 appearance-none"
              >
                <option value="BUYER">Buyer (Pharma Manufacturer / Purchaser)</option>
                <option value="SELLER">Seller (Chemical / API Vendor)</option>
                <option value="ADMIN">Admin (AasaMedChem Staff)</option>
              </select>
            </div>
            {errors.role && (
              <p className="text-xs text-rose-550 font-semibold">{errors.role.message}</p>
            )}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 mt-2 bg-primary-600 hover:bg-primary-500 disabled:bg-primary-750 text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all duration-250 shadow-lg shadow-primary-500/10 cursor-pointer"
          >
            {submitting ? (
              <div className="h-4.5 w-4.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
            ) : (
              <>
                <UserPlus size={16} />
                Create Account
              </>
            )}
          </button>
        </form>

        {/* Footer Redirect */}
        <div className="pt-2 text-center">
          <p className="text-xs text-slate-550">
            Already have an account?{' '}
            <Link
              to="/login"
              className="text-primary-600 font-semibold hover:text-primary-500 transition-colors inline-flex items-center gap-0.5"
            >
              Sign in here
              <UserPlus size={12} className="rotate-180" />
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
