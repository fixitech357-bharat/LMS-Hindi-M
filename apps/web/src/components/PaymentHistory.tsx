import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Clock, IndianRupee, ShieldCheck, CheckCircle2, XCircle, ArrowRight, X, AlertCircle, Award, CreditCard, Printer, FileText, Loader2, QrCode, Upload, BadgeCheck } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import toast from 'react-hot-toast';
import { PLANS, isPaidPlan } from '@xtutiraiseup/shared';

const API = import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000');
const UPI_ID = import.meta.env.VITE_UPI_ID || 'quickhindi@upi';

interface Payment {
  _id: string;
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  amount: number;
  planName: string;
  status: string;
  paymentMethod?: string;
  proofUrl?: string;
  proofStatus?: string;
  paymentReference?: string;
  reviewNote?: string;
  createdAt: string;
}

export const PaymentHistory: React.FC = () => {
  const [history, setHistory] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [message, setMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [activeInvoice, setActiveInvoice] = useState<Payment | null>(null);

  // UPI QR payment + screenshot upload states
  const [qrPlan, setQrPlan] = useState<{ name: string; price: number } | null>(null);
  const [qrUtr, setQrUtr] = useState('');
  const [qrProofUrl, setQrProofUrl] = useState('');
  const [qrUploading, setQrUploading] = useState(false);
  const [qrSubmitting, setQrSubmitting] = useState(false);

  // Simulated gateway modal states
  const [showSimulatedGateway, setShowSimulatedGateway] = useState(false);
  const [simulatedOrder, setSimulatedOrder] = useState<{
    orderId: string;
    amount: number;
    plan: string;
    key: string;
  } | null>(null);

  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || '{}');
    } catch {
      return {};
    }
  })();

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/payments/history`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) setHistory(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
    // Load Razorpay script dynamically
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    document.body.appendChild(script);
  }, []);

  const handleUpgrade = async (plan: string, price: number) => {
    setMessage('');
    setErrorMessage('');
    setProcessing(true);
    const token = localStorage.getItem('token');
    if (!token) {
      setProcessing(false);
      return;
    }

    try {
      // 1. Create order on backend
      const orderRes = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/payments/create-order`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ amount: price, plan })
      });
      			const orderData = await orderRes.json();
			if (!orderRes.ok) throw new Error(orderData.message || 'Order creation failed');

			// Test mode: the API returned the mock key, so show the built-in simulated gateway.
			if (orderData.key === 'mock_key_id') {
				setSimulatedOrder({ orderId: orderData.orderId, amount: orderData.amount, plan, key: orderData.key });
				setShowSimulatedGateway(true);
				setProcessing(false);
				return;
			}

			const hasRazorpaySDK = typeof (window as any).Razorpay !== 'undefined';

      if (!hasRazorpaySDK) {
        toast.error("Razorpay SDK failed to load. Please check your internet connection.");
        setProcessing(false);
        return;
      }

      // Launch real Razorpay checkout popup
      const options = {
          key: orderData.key,
          amount: orderData.amount * 100, // paise
          currency: orderData.currency || 'INR',
          name: "Quick Hindi Learning",
          description: `Upgrade to ${plan} Plan`,
          order_id: orderData.orderId,
          handler: async function (response: any) {
            setProcessing(true);
            try {
              // Verify signature
              const verifyRes = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/payments/verify`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                  orderId: orderData.orderId,
                  paymentId: response.razorpay_payment_id,
                  signature: response.razorpay_signature
                })
              });
              const verifyData = await verifyRes.json();
              if (!verifyRes.ok) throw new Error(verifyData.message || 'Verification signature failed');

              // Update local storage user tier
              const userString = localStorage.getItem('user');
              if (userString) {
                const u = JSON.parse(userString);
                u.subscription = plan;
                localStorage.setItem('user', JSON.stringify(u));
              }

              setMessage(`Success! You have successfully upgraded to ${plan} subscription.`);
              toast.success(`Success! Upgraded to ${plan}.`);
              fetchHistory();
            } catch (err: any) {
              setErrorMessage(`Payment verification failed: ${err.message}`);
              toast.error(`Verification failed: ${err.message}`);
            } finally {
              setProcessing(false);
            }
          },
          modal: {
            ondismiss: async function () {
              // Trigger explicit backend failure registration when user dismisses/cancels checkout
              try {
                await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/payments/verify`, {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                  },
                  body: JSON.stringify({
                    orderId: orderData.orderId,
                    failed: true
                  })
                });
              } catch (e) {
                console.error('Failed to notify backend of cancelled checkout', e);
              }
              setErrorMessage("Payment was cancelled or failed. Please try again.");
              setProcessing(false);
              fetchHistory();
            }
          },
          prefill: {
            name: user.name || "Student",
            email: user.email || "student@quickhindi.com"
          },
          theme: {
            color: "#3b82f6"
          }
        };

        const rzp = new (window as any).Razorpay(options);
        rzp.on('payment.failed', function (response: any) {
          toast.error(`Payment Failed: ${response.error.description}`);
        });
        rzp.open();
        setProcessing(false);

    } catch (err: any) {
      setErrorMessage(`Upgrade order initialization failed: ${err.message}`);
      setProcessing(false);
    }
  };

  const handleSimulatedPayment = async (success: boolean) => {
    if (!simulatedOrder) return;
    setShowSimulatedGateway(false);
    setProcessing(true);

    const token = localStorage.getItem('token');
    try {
      if (success) {
        // Complete mock verification
        const verifyRes = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/payments/verify`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            orderId: simulatedOrder.orderId,
            paymentId: `pay_mock_${Math.random().toString(36).substring(2, 10)}`
          })
        });
        const verifyData = await verifyRes.json();
        if (!verifyRes.ok) throw new Error(verifyData.message || 'Signature verification failed');

        // Update local storage user tier
        const userString = localStorage.getItem('user');
        if (userString) {
          const u = JSON.parse(userString);
          u.subscription = simulatedOrder.plan;
          localStorage.setItem('user', JSON.stringify(u));
        }

        setMessage(`Success! You have successfully upgraded to ${simulatedOrder.plan} subscription.`);
      } else {
        // Register explicit failure in MongoDB
        await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/payments/verify`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            orderId: simulatedOrder.orderId,
            failed: true
          })
        });
        setErrorMessage("Payment was cancelled or failed. Please try again.");
      }
      fetchHistory();
    } catch (err: any) {
      setErrorMessage(`Simulated transaction failed: ${err.message}`);
    } finally {
      setProcessing(false);
      setSimulatedOrder(null);
    }
  };

  const openQrPayment = (plan: string, price: number) => {
    setMessage('');
    setErrorMessage('');
    setQrUtr('');
    setQrProofUrl('');
    setQrPlan({ name: plan, price });
  };

  const handleProofUpload = async (file: File | null) => {
    if (!file) return;
    setQrUploading(true);
    try {
      const token = localStorage.getItem('token');
      const body = new FormData();
      body.append('file', file);
      const res = await fetch(`${API}/api/v1/media/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Upload failed');
      setQrProofUrl(data.url);
      toast.success('Screenshot uploaded');
    } catch (err: any) {
      toast.error(err.message || 'Upload failed');
    } finally {
      setQrUploading(false);
    }
  };

  const handleSubmitManualPayment = async () => {
    if (!qrPlan) return;
    if (!qrProofUrl) {
      toast.error('Please upload the payment screenshot');
      return;
    }
    setQrSubmitting(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/api/v1/payments/manual`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          plan: qrPlan.name,
          method: 'upi_qr',
          reference: qrUtr.trim(),
          proofUrl: qrProofUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Could not submit payment');
      setMessage(data.message || 'Payment sent for verification.');
      toast.success('Payment sent for verification');
      setQrPlan(null);
      fetchHistory();
    } catch (err: any) {
      toast.error(err.message || 'Could not submit payment');
    } finally {
      setQrSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 font-sans">
      {/* Upgrade cards */}
      <div>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-4">
          <h3 className="font-bold text-sm text-slate-800 flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-blue-500" /> Upgrade Subscription Tiers
          </h3>
          <span className="bg-orange-50 text-orange-700 text-[10px] font-extrabold px-3 py-1 rounded border border-orange-200 uppercase tracking-wider">
            Active Plan: {user.subscription || 'Free'}
          </span>
        </div>

        {/* Razorpay Warning alert */}
        <div className="bg-orange-50 border border-orange-200 text-orange-800 text-[11px] p-3 rounded-lg mb-4 flex items-start gap-2">
          <AlertCircle className="h-4 w-4 text-orange-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">⚠️ Razorpay Sandbox test mode active</p>
            <p className="mt-0.5 text-slate-600">This is Razorpay test mode. No real money is charged. Use simulated test payment gateway or test cards during checkout overlay verification.</p>
          </div>
        </div>

        {processing && (
          <div className="bg-blue-50 border border-blue-200 text-blue-800 text-xs p-3 rounded-lg mb-4 flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-blue-600" /> Creating order & contacting secure checkout gateway...
          </div>
        )}

        {message && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs p-3 rounded-lg mb-4 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" /> {message}
          </div>
        )}

        {errorMessage && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs p-3 rounded-lg mb-4 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" /> {errorMessage}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {PLANS.map(plan => {
            const isActive = user.subscription === plan.name;
            const currentRank = PLANS.findIndex(p => p.name === user.subscription);
            const planRank = PLANS.findIndex(p => p.name === plan.name);
            const isLower = isPaidPlan(user.subscription) && currentRank > planRank;
            return (
              <div
                key={plan.name}
                className={`relative bg-white border rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between ${
                  plan.popular ? 'border-orange-500 ring-1 ring-orange-200' : 'border-slate-200'
                }`}
              >
                {plan.popular && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-orange-500 text-white text-[9px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full whitespace-nowrap">
                    Most Requested
                  </span>
                )}
                <div>
                  <h4 className="font-bold text-base text-slate-900">{plan.name}</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">{plan.tagline}</p>
                  <p className="text-2xl font-black text-blue-700 mt-3">₹{plan.price.toLocaleString('en-IN')}</p>
                  <ul className="mt-3 space-y-1.5">
                    {plan.features.map(feature => (
                      <li key={feature} className="flex items-start gap-1.5 text-[11px] text-slate-600 leading-snug">
                        <CheckCircle2 className="h-3.5 w-3.5 text-orange-500 shrink-0 mt-px" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Button 
                  onClick={() => openQrPayment(plan.name, plan.price)} 
                  disabled={processing || isActive || isLower}
                  className={`w-full mt-4 text-xs py-2 h-auto ${plan.popular ? 'bg-orange-500 hover:bg-orange-600' : 'bg-blue-600 hover:bg-blue-700'}`}
                >
                  {isActive ? 'Active Plan' : isLower ? `Included in ${user.subscription}` : `Choose ${plan.name}`}
                </Button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Transaction Ledgers */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h3 className="font-bold text-sm text-slate-800 mb-4">Payment Transaction Ledger</h3>
        {loading && history.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-4">Connecting ledger logs...</p>
        ) : history.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-4">No transactions found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 font-semibold">
                  <th className="py-2.5">Date</th>
                  <th className="py-2.5">Order ID</th>
                  <th className="py-2.5">Amount</th>
                  <th className="py-2.5">Plan</th>
                  <th className="py-2.5">Status</th>
                  <th className="py-2.5 text-right">Invoices</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map(p => (
                  <tr key={p._id} className="text-slate-700 font-medium">
                    <td className="py-3 font-sans text-[10px] text-slate-500">{new Date(p.createdAt).toLocaleDateString()}</td>
                    <td className="py-3 font-sans text-slate-500">{p.razorpayOrderId}</td>
                    <td className="py-3 text-slate-800">₹{p.amount}</td>
                    <td className="py-3 font-bold text-blue-600">{p.planName}</td>
                    <td className="py-3">
                      <span className={`inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded font-bold uppercase ${
                        p.status === 'paid' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : p.status === 'pending' ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}>
                        {p.status === 'paid' && <BadgeCheck className="h-3 w-3" />}
                        {p.status === 'paid' ? 'PAID' : p.status === 'pending' ? 'Pending verification' : p.status}
                      </span>
                      {p.proofUrl && (
                        <a href={p.proofUrl} target="_blank" rel="noreferrer" className="block mt-1 text-[10px] text-blue-600 underline">View proof</a>
                      )}
                      {p.reviewNote && <p className="text-[10px] text-slate-400 mt-0.5">{p.reviewNote}</p>}
                    </td>
                    <td className="py-3 text-right">
                      <button 
                        onClick={() => setActiveInvoice(p)} 
                        className="text-blue-600 hover:text-blue-700 font-bold inline-flex items-center gap-1"
                      >
                        <FileText className="h-3.5 w-3.5" /> View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Simulated Gateway Modal overlay */}
      {showSimulatedGateway && simulatedOrder && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full border border-slate-200 overflow-hidden shadow-2xl flex flex-col font-sans">
            <div className="bg-blue-600 text-white p-5 text-center relative">
              <h4 className="font-extrabold text-sm uppercase tracking-wider">Razorpay Gateway Sim</h4>
              <p className="text-[10px] text-blue-100 mt-1">Test Mode Order Verification Portal</p>
            </div>
            
            <div className="p-6 space-y-4 text-xs">
              <div className="space-y-1 bg-slate-50 p-3 rounded-lg border border-slate-100">
                <div className="flex justify-between">
                  <span className="text-slate-400">Order Ref:</span>
                  <span className="font-mono text-slate-800">{simulatedOrder.orderId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Plan Tier:</span>
                  <span className="font-bold text-blue-600">{simulatedOrder.plan}</span>
                </div>
                <div className="flex justify-between pt-1.5 border-t border-slate-200/60">
                  <span className="font-bold text-slate-800">Total Price:</span>
                  <span className="font-extrabold text-slate-800">₹{simulatedOrder.amount}</span>
                </div>
              </div>

              <div className="text-[10px] text-slate-500 bg-orange-50 p-2.5 rounded border border-orange-100 flex items-start gap-1.5 leading-relaxed">
                <span className="text-orange-600 font-bold">ℹ</span>
                <span>Sandbox simulation mode: Clicking "Pay Successfully" completes backend ledger updates without active bank transactions.</span>
              </div>

              <div className="space-y-2 pt-2">
                <Button 
                  onClick={() => handleSimulatedPayment(true)} 
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs py-2.5"
                >
                  Pay Successfully (Test Mode)
                </Button>
                <Button 
                  onClick={() => handleSimulatedPayment(false)} 
                  variant="outline" 
                  className="w-full text-rose-600 hover:bg-rose-50 border-rose-200 text-xs py-2.5"
                >
                  Cancel / Fail Payment
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* UPI QR Payment + Screenshot Verification Modal */}
      {qrPlan && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 overflow-hidden shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="bg-gradient-to-r from-orange-500 to-emerald-500 text-white p-5 flex items-center justify-between">
              <div>
                <h4 className="font-extrabold text-sm flex items-center gap-2"><QrCode className="h-4 w-4" /> Scan QR to Pay</h4>
                <p className="text-[11px] text-white/90 mt-0.5">{qrPlan.name} Plan • ₹{qrPlan.price.toLocaleString('en-IN')}</p>
              </div>
              <button onClick={() => setQrPlan(null)} className="p-1 rounded hover:bg-white/20"><X className="h-4 w-4" /></button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col items-center gap-3">
                <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm">
                  <QRCodeSVG
                    value={`upi://pay?pa=${encodeURIComponent(UPI_ID)}&pn=${encodeURIComponent('Quick Hindi Learning')}&am=${qrPlan.price}&cu=INR&tn=${encodeURIComponent(qrPlan.name + ' Plan')}`}
                    size={180}
                    level="M"
                    fgColor="#0f172a"
                  />
                </div>
                <div className="text-center">
                  <p className="font-black text-lg text-emerald-700">₹{qrPlan.price.toLocaleString('en-IN')}</p>
                  <p className="text-[11px] text-slate-500">UPI ID: <span className="font-bold text-slate-800">{UPI_ID}</span></p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Scan with any UPI app and pay the exact amount.</p>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-700">UPI Reference / UTR number</label>
                <input
                  value={qrUtr}
                  onChange={(e) => setQrUtr(e.target.value)}
                  placeholder="Example: 430123456789"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 outline-none focus:border-orange-400"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-700">Payment screenshot <span className="text-rose-500">*</span></label>
                <label className={`flex items-center justify-center gap-2 border-2 border-dashed rounded-xl p-3 cursor-pointer transition-colors ${qrProofUrl ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : 'border-slate-300 hover:border-orange-400 text-slate-500'}`}>
                  {qrUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : qrProofUrl ? <CheckCircle2 className="h-4 w-4" /> : <Upload className="h-4 w-4" />}
                  <span className="font-semibold">{qrUploading ? 'Uploading...' : qrProofUrl ? 'Screenshot uploaded — change file' : 'Upload payment screenshot (JPG / PNG)'}</span>
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => handleProofUpload(e.target.files?.[0] || null)} />
                </label>
                {qrProofUrl && (
                  <img src={qrProofUrl} alt="Payment proof" className="mt-2 max-h-36 rounded-lg border border-slate-200 mx-auto" />
                )}
              </div>

              <div className="bg-amber-50 border border-amber-200 text-amber-800 text-[10px] p-2.5 rounded-lg">
                After you send the form, the admin checks your screenshot and activates your plan. You will get a notification when approved.
              </div>

              <Button
                onClick={handleSubmitManualPayment}
                disabled={qrSubmitting || qrUploading || !qrProofUrl}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs py-2.5 h-auto gap-1.5"
              >
                {qrSubmitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldCheck className="h-3.5 w-3.5" />}
                Submit for Payment Verification
              </Button>
              <button
                onClick={() => { const p = qrPlan; setQrPlan(null); handleUpgrade(p.name, p.price); }}
                disabled={processing}
                className="w-full text-[11px] text-blue-600 hover:underline"
              >
                Or pay online with Razorpay (test mode)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Invoice Modal */}
      {activeInvoice && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-2xl p-6 relative">
            <button 
              onClick={() => setActiveInvoice(null)} 
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 text-sm font-semibold"
            >
              ✕
            </button>
            <div className="text-center pb-4 border-b border-slate-100">
              <Award className="h-8 w-8 text-blue-600 mx-auto mb-2" />
              <h4 className="font-bold text-sm text-slate-800">Quick Hindi Learning</h4>
              <p className="text-[10px] text-slate-400">Payment Invoice Receipt</p>
            </div>
            <div className="py-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Transaction ID:</span>
                <span className="font-sans font-semibold text-slate-700">{activeInvoice.razorpayPaymentId || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Order ID:</span>
                <span className="font-sans font-semibold text-slate-700">{activeInvoice.razorpayOrderId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Date:</span>
                <span className="font-sans text-slate-700">{new Date(activeInvoice.createdAt).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Plan Category:</span>
                <span className="font-bold text-blue-600">{activeInvoice.planName}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-100 font-bold">
                <span className="text-slate-800">Total Paid:</span>
                <span className="text-slate-800 text-sm">₹{activeInvoice.amount}</span>
              </div>
            </div>
            <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
              <Button 
                onClick={() => window.print()} 
                className="text-xs bg-slate-800 hover:bg-slate-900 h-8 gap-1.5"
              >
                <Printer className="h-3.5 w-3.5" /> Print Invoice
              </Button>
              <Button 
                onClick={() => setActiveInvoice(null)} 
                variant="outline" 
                className="text-xs h-8"
              >
                Dismiss
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
