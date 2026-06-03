import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authService } from '../services/api';
import { Activity, Mail, Lock, LogIn, ArrowRight } from 'lucide-react';

export default function Login() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      const result = await authService.login(data.email, data.password);
      login(result.token, result.user);
      showToast(`Welcome back, ${result.user.username}!`, 'success');
      navigate('/dashboard');
    } catch (error) {
      console.error(error);
      const errMsg = error.response?.data?.message || 'Login failed. Please check your credentials.';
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
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">Access Sourcing Portal</h2>
          <p className="text-slate-500 text-xs font-medium">Sign in to manage inventory, RFQs, and orders</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {/* Email / Username Input */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Email Address or Username</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                <Mail size={16} />
              </span>
              <input
                type="text"
                {...register('email', { required: 'Email or Username is required' })}
                placeholder="enter email or username"
                className={`w-full bg-white border rounded-xl py-3 pl-11 pr-4 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500 transition-all duration-200
                  ${errors.email ? 'border-rose-500/50' : 'border-slate-250'}`}
              />
            </div>
            {errors.email && (
              <p className="text-xs text-rose-500 font-semibold">{errors.email.message}</p>
            )}
          </div>

          {/* Password Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">Password</label>
            </div>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                <Lock size={16} />
              </span>
              <input
                type="password"
                {...register('password', { required: 'Password is required' })}
                placeholder="••••••••"
                className={`w-full bg-white border rounded-xl py-3 pl-11 pr-4 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500 transition-all duration-200
                  ${errors.password ? 'border-rose-500/50' : 'border-slate-250'}`}
              />
            </div>
            {errors.password && (
              <p className="text-xs text-rose-500 font-semibold">{errors.password.message}</p>
            )}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 bg-primary-600 hover:bg-primary-500 disabled:bg-primary-750 text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all duration-250 shadow-lg shadow-primary-500/10 cursor-pointer"
          >
            {submitting ? (
              <div className="h-4.5 w-4.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
            ) : (
              <>
                <LogIn size={16} />
                Sign In to Portal
              </>
            )}
          </button>
        </form>

        {/* Footer Redirect */}
        <div className="pt-2 text-center">
          <p className="text-xs text-slate-550">
            New to AasaMedChem?{' '}
            <Link
              to="/register"
              className="text-primary-600 font-semibold hover:text-primary-500 transition-colors inline-flex items-center gap-0.5"
            >
              Register account
              <ArrowRight size={12} />
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
