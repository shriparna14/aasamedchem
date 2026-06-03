import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { quotationService, orderService } from '../services/api';
import { formatDisplayPrice, formatDisplayQuantity } from '../utils/conversion';
import {
  FileText,
  Clock,
  CheckCircle,
  XCircle,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  Sparkles,
  ArrowRight,
  TrendingUp,
  Loader
} from 'lucide-react';

export default function Quotations() {
  const { user, isAdmin, isBuyer, isSeller } = useAuth();
  const { showToast } = useToast();

  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedQuoteId, setExpandedQuoteId] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  const fetchQuotations = async () => {
    setLoading(true);
    try {
      const data = await quotationService.getAll();
      setQuotations(data.quotations);
    } catch (error) {
      console.error('Error fetching quotations:', error);
      showToast('Error loading quotations list', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuotations();
  }, []);

  const toggleExpand = (id) => {
    setExpandedQuoteId(expandedQuoteId === id ? null : id);
  };

  const handleStatusUpdate = async (id, status) => {
    setUpdatingId(id);
    try {
      await quotationService.updateStatus(id, status);
      showToast(`Quotation status updated to ${status}`, 'success');
      fetchQuotations();
    } catch (error) {
      console.error('Status update error:', error);
      showToast(error.response?.data?.message || 'Error updating status', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const convertToOrder = async (quotation) => {
    setUpdatingId(quotation.id);
    try {
      await orderService.create({
        quotation_id: quotation.id,
        remarks: `Converted from approved Quotation #${quotation.id}`
      });
      showToast('Order placed successfully from approved quotation!', 'success');
      fetchQuotations();
    } catch (error) {
      console.error('Order creation error:', error);
      showToast(error.response?.data?.message || 'Error placing order', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const getStatusStyle = (status) => {
    switch (status) {
      case 'PENDING':
        return 'bg-amber-50 border-amber-200 text-amber-700';
      case 'APPROVED':
        return 'bg-emerald-50 border-emerald-200 text-emerald-700';
      case 'REJECTED':
        return 'bg-rose-50 border-rose-250 text-rose-700';
      default:
        return 'bg-slate-50 border-slate-200 text-slate-700';
    }
  };

  return (
    <div className="space-y-6 animate-slide-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Quotation RFQs</h1>
        <p className="text-slate-500 text-xs mt-1">
          Review bulk sourcing bids. Buyers request quotes, Admin updates status, and Buyers place orders from approved quotes.
        </p>
      </div>

      {/* Quotation List */}
      {loading ? (
        <div className="h-[40vh] flex items-center justify-center">
          <Loader className="animate-spin text-primary-500 h-8 w-8" />
        </div>
      ) : quotations.length === 0 ? (
        <div className="h-[30vh] border border-slate-200 border-dashed rounded-2xl flex flex-col items-center justify-center text-slate-400 gap-2 bg-white shadow-sm">
          <FileText size={28} className="text-slate-400" />
          <p className="text-sm font-medium">No quotations registered in system.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {quotations.map((quote) => {
            const isExpanded = expandedQuoteId === quote.id;
            const isPending = quote.status === 'PENDING';
            const isApproved = quote.status === 'APPROVED';
            const isProcessing = updatingId === quote.id;

            return (
              <div
                key={quote.id}
                className={`bg-white border rounded-2xl overflow-hidden transition-all duration-200 shadow-sm
                  ${isExpanded ? 'border-slate-300 bg-white shadow-md' : 'border-slate-200 hover:border-slate-300'}`}
              >
                {/* Summary Row */}
                <div
                  onClick={() => toggleExpand(quote.id)}
                  className="px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer select-none"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500 border border-slate-200">
                      <FileText size={18} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-slate-900 text-sm">RFQ #{quote.id}</span>
                        <span className="text-[10px] text-slate-500 font-medium">
                          {new Date(quote.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        Sourced by: <strong className="text-slate-800 font-semibold">{quote.buyer_name}</strong>
                      </p>
                    </div>
                  </div>

                  {/* Status & Pricing */}
                  <div className="flex items-center gap-4 self-end sm:self-auto">
                    <div className="text-right">
                      <span className="text-[10px] text-slate-500 block">RFQ Value Estimate</span>
                      <span className="text-base font-extrabold text-slate-900">
                        {formatDisplayPrice(quote.total_price)}
                      </span>
                    </div>

                    <span className={`inline-block text-[10px] font-extrabold px-2.5 py-1 rounded-full border ${getStatusStyle(quote.status)}`}>
                      {quote.status}
                    </span>

                    {isExpanded ? <ChevronUp size={16} className="text-slate-550" /> : <ChevronDown size={16} className="text-slate-550" />}
                  </div>
                </div>

                {/* Expanded Details Panel */}
                {isExpanded && (
                  <div className="px-6 pb-6 pt-2 border-t border-slate-100 space-y-5 animate-slide-in">
                    {/* Remarks block */}
                    {quote.remarks && (
                      <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl flex items-start gap-2 text-xs">
                        <MessageSquare className="text-primary-600 shrink-0 mt-0.5" size={14} />
                        <div>
                          <span className="font-bold text-slate-800 block mb-0.5">Buyer Packaging/Sourcing Demands</span>
                          <span className="text-slate-650 leading-relaxed">{quote.remarks}</span>
                        </div>
                      </div>
                    )}

                    {/* Detailed Items Table */}
                    <div className="space-y-3">
                      <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">RFQ Items Breakdown</h4>
                      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-slate-555 text-[10px] font-bold">
                              <th className="px-4 py-3">Compound</th>
                              <th className="px-4 py-3 text-right">Requested Qty</th>
                              <th className="px-4 py-3 text-right">Base Quantity Equivalency</th>
                              <th className="px-4 py-3 text-right">Base Unit Price</th>
                              <th className="px-4 py-3 text-right">Calculated Est.</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-slate-700">
                            {quote.items.map((item) => (
                              <tr key={item.id}>
                                <td className="px-4 py-3.5">
                                  <div>
                                    <span className="font-semibold text-slate-900 block">{item.product_name}</span>
                                    <span className="font-mono text-[9px] text-slate-400">{item.product_sku}</span>
                                  </div>
                                </td>
                                <td className="px-4 py-3.5 text-right font-mono font-medium">
                                  {formatDisplayQuantity(item.requested_quantity)} {item.requested_unit}
                                </td>
                                <td className="px-4 py-3.5 text-right font-mono text-slate-500">
                                  {formatDisplayQuantity(item.base_quantity)}
                                </td>
                                <td className="px-4 py-3.5 text-right font-mono text-slate-500">
                                  {formatDisplayPrice(item.price_per_base_unit)}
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

                    {/* Action Panel */}
                    <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
                      {isProcessing && (
                        <div className="flex items-center gap-2 text-xs text-slate-500 font-semibold">
                          <Loader className="animate-spin text-primary-500" size={14} />
                          Processing action...
                        </div>
                      )}

                      {/* Admin Controls */}
                      {isAdmin && isPending && !isProcessing && (
                        <>
                          <button
                            onClick={() => handleStatusUpdate(quote.id, 'REJECTED')}
                            className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-250 rounded-xl text-xs font-bold transition-all cursor-pointer"
                          >
                            Reject Quote
                          </button>
                          <button
                            onClick={() => handleStatusUpdate(quote.id, 'APPROVED')}
                            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-emerald-500/10 transition-all cursor-pointer"
                          >
                            Approve Quote
                          </button>
                        </>
                      )}

                      {/* Buyer Sourcing Actions */}
                      {isBuyer && isApproved && !isProcessing && (
                        <button
                          onClick={() => convertToOrder(quote)}
                          className="px-4 py-2 bg-primary-600 hover:bg-primary-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-primary-500/10 flex items-center gap-1.5 transition-all group cursor-pointer"
                        >
                          <Sparkles size={13} className="animate-pulse text-amber-300" />
                          Convert to Order
                          <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
