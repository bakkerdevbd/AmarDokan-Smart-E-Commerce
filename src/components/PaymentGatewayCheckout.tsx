import React, { useState, useEffect } from 'react';
import { useStore } from '../context/StoreContext';
import {
  ShieldCheck,
  Lock,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  Loader2,
  QrCode,
  CreditCard,
  Building,
  Smartphone,
  Clock,
  Phone,
  ExternalLink,
  RefreshCw,
  Globe
} from 'lucide-react';
import { BkashLogo, NagadLogo, RocketLogo, UpayLogo, SslcommerzLogo, BanglaQrLogo } from './PaymentLogos';

export const PaymentGatewayCheckout: React.FC = () => {
  const {
    activePaymentSession,
    verifyPaymentSession,
    cancelPaymentSession,
    t,
    lang
  } = useStore();

  const [step, setStep] = useState<'input' | 'otp' | 'pin' | 'processing' | 'success'>('input');
  const [payerAccount, setPayerAccount] = useState('01712-345678');
  const [otp, setOtp] = useState('583921');
  const [pin, setPin] = useState('•••••');
  const [cardNumber, setCardNumber] = useState('4242 •••• •••• 4242');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [cardCvv, setCardCvv] = useState('889');
  const [cardHolder, setCardHolder] = useState('Tanvir Ahmed');
  const [activeTab, setActiveTab] = useState<'cards' | 'mobile' | 'netbanking'>('mobile');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [timeLeft, setTimeLeft] = useState(300); // 5 min countdown
  const [redirectCountdown, setRedirectCountdown] = useState(3);
  const [generatedTrxId, setGeneratedTrxId] = useState('');

  // Local language toggle inside the gateway if customer wants to switch
  const [gatewayLang, setGatewayLang] = useState<'bn' | 'en'>(lang);

  useEffect(() => {
    setGatewayLang(lang);
  }, [lang]);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  if (!activePaymentSession) {
    return (
      <div className="min-h-screen bg-[#4a4d52] flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl p-8 max-w-md w-full text-center shadow-2xl">
          <AlertCircle className="w-12 h-12 text-amber-500 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-800 mb-2">
            {lang === 'bn' ? 'কোনো সক্রিয় পেমেন্ট সেশন পাওয়া যায়নি' : 'No Active Payment Session Found'}
          </h2>
          <p className="text-xs text-slate-500 mb-6">
            {lang === 'bn'
              ? 'আপনার পেমেন্ট সেশনের মেয়াদ শেষ হয়েছে অথবা সেশন টোকেন বাতিল করা হয়েছে।'
              : 'Your payment session has expired or the token was cancelled.'}
          </p>
          <button
            onClick={() => cancelPaymentSession('')}
            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer transition-colors"
          >
            {lang === 'bn' ? 'চেকআউটে ফিরে যান' : 'Return to Checkout'}
          </button>
        </div>
      </div>
    );
  }

  const { token, orderNumber, total, gateway, order } = activePaymentSession;
  const gwCode = (gateway?.code || order.paymentMethod || 'bkash').toLowerCase();

  // Official Developer Gateway URLs (bKash Tokenized Checkout without agreement docs: https://developer.bka.sh)
  const getSimulatedUrl = () => {
    switch (gwCode) {
      case 'bkash':
        return gateway?.isSandbox
          ? `https://sandbox.bka.sh/v1.2.0-beta/tokenized/checkout?paymentID=TR_${token.slice(0, 14)}&status=success`
          : `https://payment.bkash.com/v1.2.0/tokenized/checkout?paymentID=TR_${token.slice(0, 14)}`;
      case 'nagad':
        return `https://payment.mynagad.com:30000/check-out/PAY_${token.slice(0, 16)}`;
      case 'rocket':
        return `https://pgw.dutchbanglabank.com/rocket/checkout?sessionToken=${token.slice(0, 16)}`;
      case 'upay':
        return `https://pg.upay.com.bd/payment/v2/checkout?token=${token.slice(0, 16)}`;
      case 'sslcommerz':
        return `https://securepay.sslcommerz.com/gwprocess/v4/gw.php?Q=${token.slice(0, 14)}`;
      case 'bangla_qr':
        return `https://banglaqr.bb.org.bd/emvco/checkout?session=${token.slice(0, 16)}`;
      default:
        return `https://payment.bkash.com/v1.2.0/tokenized/checkout?paymentID=${token.slice(0, 16)}`;
    }
  };

  const handleProceedPayment = async () => {
    setErrorMsg(null);
    setIsSubmitting(true);
    setStep('processing');

    const randomSuffix = Math.random().toString(36).substring(2, 7).toUpperCase();
    const trx = `TRX_${gwCode.toUpperCase()}_${Date.now().toString().slice(-6)}${randomSuffix}`;
    setGeneratedTrxId(trx);

    try {
      // Realistic gateway network handshake
      await new Promise(resolve => setTimeout(resolve, 1400));

      await verifyPaymentSession({
        paymentToken: token,
        payerAccount,
        otp,
        pin,
        transactionId: trx,
      });

      setStep('success');

      // Countdown to redirect back to store with response
      let remaining = 3;
      setRedirectCountdown(remaining);
      const interval = setInterval(() => {
        remaining -= 1;
        setRedirectCountdown(remaining);
        if (remaining <= 0) {
          clearInterval(interval);
        }
      }, 1000);
    } catch (err: any) {
      setErrorMsg(err.message || 'পেমেন্ট সম্পন্ন করা সম্ভব হয়নি। অনুগ্রহ করে পুনরায় চেষ্টা করুন।');
      setStep('input');
    } finally {
      setIsSubmitting(false);
    }
  };

  // ---------------------------------------------------------------------------
  // Top Browser Address Bar & Redirect Frame (Simulating true external redirect)
  // ---------------------------------------------------------------------------
  const renderBrowserUrlBar = () => (
    <div className="max-w-2xl mx-auto mb-4 bg-slate-900/95 backdrop-blur-md rounded-xl p-2.5 px-4 shadow-xl border border-slate-700/60 text-slate-300 text-xs flex items-center justify-between gap-3">
      {/* Left controls */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={() => cancelPaymentSession(token)}
          className="text-slate-400 hover:text-white transition-colors cursor-pointer"
          title={gatewayLang === 'bn' ? 'বাতিল করে দোকানে ফিরে যান' : 'Cancel and return to store'}
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <span className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
        <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/80" />
        <span className="w-2.5 h-2.5 rounded-full bg-green-500/80" />
      </div>

      {/* Center Simulated URL with SSL padlock */}
      <div className="flex-1 max-w-lg bg-slate-950/80 rounded-lg py-1 px-3 border border-slate-800 flex items-center justify-center gap-2 font-mono text-[11px] text-slate-300 truncate">
        <Lock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
        <span className="truncate">{getSimulatedUrl()}</span>
      </div>

      {/* Right SSL status */}
      <div className="flex items-center gap-2 shrink-0">
        <span className="hidden sm:inline-flex items-center gap-1 text-[10px] text-emerald-400 font-semibold bg-emerald-950/50 px-2 py-0.5 rounded border border-emerald-800/40">
          <ShieldCheck className="w-3 h-3" />
          <span>TLS 1.3 256-bit</span>
        </span>
        <button
          onClick={() => setGatewayLang(l => (l === 'bn' ? 'en' : 'bn'))}
          className="text-slate-400 hover:text-white text-[11px] font-bold px-2 py-0.5 rounded bg-slate-800 cursor-pointer"
        >
          {gatewayLang === 'bn' ? 'EN' : 'বাং'}
        </button>
      </div>
    </div>
  );

  // ---------------------------------------------------------------------------
  // Success Redirect Screen (Redirecting back to Merchant Store)
  // ---------------------------------------------------------------------------
  if (step === 'success') {
    return (
      <div className="min-h-screen bg-[#4a4d52] flex flex-col justify-center items-center p-4">
        {renderBrowserUrlBar()}
        <div className="bg-white rounded-2xl max-w-md w-full p-8 text-center shadow-2xl space-y-4 border border-emerald-200">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <h2 className="text-xl font-black text-slate-900">
            {gatewayLang === 'bn' ? 'পেমেন্ট সফল হয়েছে!' : 'Payment Successful!'}
          </h2>

          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-xs text-left">
            <div className="flex justify-between">
              <span className="text-slate-500">{gatewayLang === 'bn' ? 'গেটওয়ে:' : 'Gateway:'}</span>
              <strong className="text-slate-900 uppercase">{gwCode} Payment</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">{gatewayLang === 'bn' ? 'ট্রানজেকশন আইডি:' : 'Trx ID:'}</span>
              <strong className="text-emerald-700 font-mono">{generatedTrxId}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">{gatewayLang === 'bn' ? 'পরিশোধিত মূল্য:' : 'Amount Paid:'}</span>
              <strong className="text-slate-900 font-bold">৳{total.toLocaleString()}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">{gatewayLang === 'bn' ? 'অর্ডার নম্বর:' : 'Order No:'}</span>
              <strong className="text-slate-900 font-mono">#{orderNumber}</strong>
            </div>
          </div>

          <div className="pt-2 text-xs text-slate-500 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
            <span>
              {gatewayLang === 'bn'
                ? `মার্চেন্ট স্টোরে রিডাইরেক্ট হচ্ছে (${redirectCountdown} সেকেন্ড)...`
                : `Redirecting to AmarDokan store (${redirectCountdown}s)...`}
            </span>
          </div>

          <p className="text-[10px] text-slate-400">
            {gatewayLang === 'bn'
              ? 'স্টক নিশ্চিত করে ইনভয়েস প্রস্তুত করা হয়েছে।'
              : 'Inventory reserved and printable invoice generated.'}
          </p>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // 1. bKash Gateway Interface (Exactly matches user screenshot train-pay.shohoz.com)
  // ---------------------------------------------------------------------------
  const renderBkashGateway = () => (
    <div className="w-full max-w-[480px] mx-auto bg-white rounded-sm shadow-2xl overflow-hidden">
      {/* Top White Header with bKash Bird Logo */}
      <div className="py-4 text-center border-b border-slate-100 flex items-center justify-center">
        <BkashLogo size="lg" />
      </div>

      {/* Subheader: Left Merchant info, Right Amount */}
      <div className="px-6 py-3.5 bg-white border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-emerald-700 text-white flex items-center justify-center font-bold text-xs shrink-0 border border-emerald-800">
            আ
          </div>
          <div className="text-left">
            <div className="text-xs font-bold text-slate-800">AmarDokan Online Store</div>
            <div className="text-[11px] text-slate-500 font-mono">Inv No: {orderNumber}</div>
          </div>
        </div>
        <div className="text-right">
          <span className="text-2xl font-black text-slate-900">৳{total.toLocaleString()}</span>
        </div>
      </div>

      {/* Pink Middle Body (Matches user screenshot: #e2136e) */}
      <div className="bg-[#e2136e] px-8 py-7 text-white text-center space-y-4">
        {errorMsg && (
          <div className="p-2.5 bg-white text-red-600 rounded text-xs font-bold flex items-center gap-2 text-left">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {step === 'input' && (
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-white tracking-wide">
              {gatewayLang === 'bn' ? 'আপনার বিকাশ অ্যাকাউন্ট নম্বর' : 'Your bKash Account Number'}
            </label>
            <input
              type="text"
              value={payerAccount}
              onChange={e => setPayerAccount(e.target.value)}
              placeholder="e.g 01XXXXXXXXX"
              className="w-full px-4 py-3 bg-white text-slate-900 text-center text-sm font-mono font-bold rounded-sm focus:outline-none placeholder:text-slate-400 shadow-inner"
            />
            <p className="text-[11px] text-pink-100 pt-1">
              {gatewayLang === 'bn' ? 'নিশ্চিত করুন এবং এগিয়ে যান, ' : 'Confirm and proceed, '}
              <span className="underline cursor-pointer">
                {gatewayLang === 'bn' ? 'শর্তাবলী' : 'terms & conditions'}
              </span>
            </p>
          </div>
        )}

        {step === 'otp' && (
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-white">
              {gatewayLang === 'bn'
                ? `বিকাশ ভেরিফিকেশন কোড (OTP) দিন (${payerAccount})`
                : `Enter bKash Verification Code (${payerAccount})`}
            </label>
            <input
              type="text"
              value={otp}
              onChange={e => setOtp(e.target.value)}
              maxLength={6}
              placeholder="e.g 123456"
              className="w-full px-4 py-3 bg-white text-slate-900 text-center text-lg font-mono tracking-widest font-bold rounded-sm focus:outline-none"
            />
            <p className="text-[11px] text-pink-100">
              {gatewayLang === 'bn' ? 'কোড পাননি? ' : "Didn't receive code? "}
              <button
                type="button"
                onClick={() => setOtp('654321')}
                className="underline font-bold cursor-pointer"
              >
                {gatewayLang === 'bn' ? 'পুনরায় পাঠান' : 'Resend Code'}
              </button>
            </p>
          </div>
        )}

        {step === 'pin' && (
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-white">
              {gatewayLang === 'bn' ? 'বিকাশ গোপন পিন (PIN) দিন' : 'Enter bKash PIN'}
            </label>
            <input
              type="password"
              value={pin}
              onChange={e => setPin(e.target.value)}
              maxLength={5}
              placeholder="•••••"
              className="w-full px-4 py-3 bg-white text-slate-900 text-center text-xl font-mono tracking-widest font-bold rounded-sm focus:outline-none"
            />
            <p className="text-[10px] text-pink-200 flex items-center justify-center gap-1">
              <Lock className="w-3 h-3" />
              <span>{gatewayLang === 'bn' ? 'পিন সর্বদা গোপন রাখুন' : 'Never share your PIN with anyone'}</span>
            </p>
          </div>
        )}

        {step === 'processing' && (
          <div className="py-6 space-y-3 text-center">
            <Loader2 className="w-10 h-10 text-white animate-spin mx-auto" />
            <p className="text-sm font-bold text-white">
              {gatewayLang === 'bn' ? 'বিকাশ পেমেন্ট প্রসেসিং হচ্ছে...' : 'Processing bKash Payment...'}
            </p>
            <p className="text-[11px] text-pink-200 font-mono">Token: {token.slice(0, 16)}...</p>
          </div>
        )}
      </div>

      {/* Bottom White Bar with Cancel & Confirm (Exact match to screenshot) */}
      <div className="px-8 py-5 bg-white space-y-4">
        {step !== 'processing' && (
          <div className="grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => cancelPaymentSession(token)}
              className="w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-sm text-xs font-bold transition-colors cursor-pointer border border-slate-300"
            >
              {gatewayLang === 'bn' ? 'বাতিল (Cancel)' : 'Cancel'}
            </button>

            {step === 'input' && (
              <button
                type="button"
                onClick={() => setStep('otp')}
                className="w-full py-2.5 px-4 bg-[#e2136e] hover:bg-[#c10f5d] text-white rounded-sm text-xs font-bold transition-colors cursor-pointer"
              >
                {gatewayLang === 'bn' ? 'নিশ্চিত করুন' : 'Confirm'}
              </button>
            )}

            {step === 'otp' && (
              <button
                type="button"
                onClick={() => setStep('pin')}
                className="w-full py-2.5 px-4 bg-[#e2136e] hover:bg-[#c10f5d] text-white rounded-sm text-xs font-bold transition-colors cursor-pointer"
              >
                {gatewayLang === 'bn' ? 'নিশ্চিত করুন' : 'Confirm'}
              </button>
            )}

            {step === 'pin' && (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleProceedPayment}
                className="w-full py-2.5 px-4 bg-[#e2136e] hover:bg-[#c10f5d] text-white rounded-sm text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : (gatewayLang === 'bn' ? 'পেমেন্ট সম্পন্ন করুন' : 'Complete Payment')}
              </button>
            )}
          </div>
        )}

        {/* Helpline & Copyright */}
        <div className="text-center space-y-1 pt-1">
          <div className="flex items-center justify-center gap-1.5 text-xs text-red-600 font-bold">
            <Phone className="w-3.5 h-3.5" />
            <span>16247</span>
          </div>
          <div className="text-[10px] text-slate-400">
            © 2026 bKash, All Rights Reserved
          </div>
        </div>
      </div>
    </div>
  );

  // ---------------------------------------------------------------------------
  // 2. Rocket DBBL Gateway Interface (Dedicated Dutch-Bangla Bank Rocket Portal)
  // ---------------------------------------------------------------------------
  const renderRocketGateway = () => (
    <div className="w-full max-w-[480px] mx-auto bg-white rounded-sm shadow-2xl overflow-hidden border border-purple-200">
      {/* Top Header */}
      <div className="py-4 text-center border-b border-slate-100 flex items-center justify-center bg-white">
        <RocketLogo size="lg" />
      </div>

      {/* Subheader */}
      <div className="px-6 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-[#8B2B82] text-white flex items-center justify-center font-bold text-xs shrink-0">
            DBBL
          </div>
          <div className="text-left">
            <div className="text-xs font-bold text-slate-800">AmarDokan Online Store</div>
            <div className="text-[11px] text-slate-500 font-mono">Invoice #{orderNumber}</div>
          </div>
        </div>
        <div className="text-right">
          <span className="text-2xl font-black text-[#8B2B82]">৳{total.toLocaleString()}</span>
        </div>
      </div>

      {/* Rocket Magenta Middle Body (#8B2B82) */}
      <div className="bg-[#8B2B82] px-8 py-7 text-white text-center space-y-4">
        {errorMsg && (
          <div className="p-2.5 bg-white text-red-600 rounded text-xs font-bold flex items-center gap-2 text-left">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {step === 'input' && (
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-white">
              {gatewayLang === 'bn' ? 'রকেট ১২-ডিজিট অ্যাকাউন্ট নম্বর দিন' : 'Enter 12-digit Rocket Account Number'}
            </label>
            <input
              type="text"
              value={payerAccount}
              onChange={e => setPayerAccount(e.target.value)}
              placeholder="e.g 01XXXXXXXXX-X"
              className="w-full px-4 py-3 bg-white text-slate-900 text-center text-sm font-mono font-bold rounded-sm focus:outline-none placeholder:text-slate-400"
            />
            <p className="text-[11px] text-purple-200">
              {gatewayLang === 'bn'
                ? 'চেক ডিজিট সহ ১২ সংখ্যার রকেট নম্বর লিখুন'
                : 'Include the 12th check digit of your Rocket number'}
            </p>
          </div>
        )}

        {step === 'otp' && (
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-white">
              {gatewayLang === 'bn' ? 'রকেট ওটিপি (OTP) ভেরিফিকেশন' : 'Rocket OTP Verification'}
            </label>
            <input
              type="text"
              value={otp}
              onChange={e => setOtp(e.target.value)}
              maxLength={6}
              className="w-full px-4 py-3 bg-white text-slate-900 text-center text-lg font-mono tracking-widest font-bold rounded-sm focus:outline-none"
            />
          </div>
        )}

        {step === 'pin' && (
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-white">
              {gatewayLang === 'bn' ? 'রকেট ৪-ডিজিট পিন (PIN) দিন' : 'Enter Rocket 4-Digit PIN'}
            </label>
            <input
              type="password"
              value={pin}
              onChange={e => setPin(e.target.value)}
              maxLength={4}
              placeholder="••••"
              className="w-full px-4 py-3 bg-white text-slate-900 text-center text-xl font-mono tracking-widest font-bold rounded-sm focus:outline-none"
            />
          </div>
        )}

        {step === 'processing' && (
          <div className="py-6 space-y-3 text-center">
            <Loader2 className="w-10 h-10 text-white animate-spin mx-auto" />
            <p className="text-sm font-bold text-white">
              {gatewayLang === 'bn' ? 'ডাচ-বাংলা ব্যাংক রকেটে প্রসেসিং হচ্ছে...' : 'Processing DBBL Rocket Payment...'}
            </p>
          </div>
        )}
      </div>

      {/* Bottom Bar */}
      <div className="px-8 py-5 bg-white space-y-4">
        {step !== 'processing' && (
          <div className="grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => cancelPaymentSession(token)}
              className="w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-sm text-xs font-bold transition-colors border border-slate-300"
            >
              {gatewayLang === 'bn' ? 'বাতিল' : 'Cancel'}
            </button>

            {step === 'input' && (
              <button
                type="button"
                onClick={() => setStep('otp')}
                className="w-full py-2.5 px-4 bg-[#8B2B82] hover:bg-[#6c1d61] text-white rounded-sm text-xs font-bold transition-colors"
              >
                {gatewayLang === 'bn' ? 'পরবর্তী' : 'Next'}
              </button>
            )}

            {step === 'otp' && (
              <button
                type="button"
                onClick={() => setStep('pin')}
                className="w-full py-2.5 px-4 bg-[#8B2B82] hover:bg-[#6c1d61] text-white rounded-sm text-xs font-bold transition-colors"
              >
                {gatewayLang === 'bn' ? 'নিশ্চিত করুন' : 'Confirm'}
              </button>
            )}

            {step === 'pin' && (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleProceedPayment}
                className="w-full py-2.5 px-4 bg-[#8B2B82] hover:bg-[#6c1d61] text-white rounded-sm text-xs font-bold transition-colors disabled:opacity-50"
              >
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : (gatewayLang === 'bn' ? 'পেমেন্ট সম্পন্ন করুন' : 'Complete Payment')}
              </button>
            )}
          </div>
        )}

        <div className="text-center space-y-1 pt-1">
          <div className="flex items-center justify-center gap-1.5 text-xs text-[#8B2B82] font-bold">
            <Phone className="w-3.5 h-3.5" />
            <span>16216</span>
          </div>
          <div className="text-[10px] text-slate-400">
            © 2026 Dutch-Bangla Bank Limited, All Rights Reserved
          </div>
        </div>
      </div>
    </div>
  );

  // ---------------------------------------------------------------------------
  // 3. Upay Gateway Interface (UCB Fintech Digital Wallet)
  // ---------------------------------------------------------------------------
  const renderUpayGateway = () => (
    <div className="w-full max-w-[480px] mx-auto bg-white rounded-sm shadow-2xl overflow-hidden border border-blue-200">
      <div className="py-4 text-center border-b border-slate-100 flex items-center justify-center bg-white">
        <UpayLogo size="lg" />
      </div>

      <div className="px-6 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-[#0C2340] text-[#FFC72C] flex items-center justify-center font-black text-xs shrink-0">
            upay
          </div>
          <div className="text-left">
            <div className="text-xs font-bold text-slate-800">AmarDokan Online Store</div>
            <div className="text-[11px] text-slate-500 font-mono">Invoice #{orderNumber}</div>
          </div>
        </div>
        <div className="text-right">
          <span className="text-2xl font-black text-[#0C2340]">৳{total.toLocaleString()}</span>
        </div>
      </div>

      {/* Upay Navy Blue Body (#0C2340) with Gold Accent */}
      <div className="bg-[#0C2340] px-8 py-7 text-white text-center space-y-4">
        {errorMsg && (
          <div className="p-2.5 bg-white text-red-600 rounded text-xs font-bold flex items-center gap-2 text-left">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {step === 'input' && (
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-white">
              {gatewayLang === 'bn' ? 'আপনার উপায় অ্যাকাউন্ট নম্বর দিন' : 'Enter Your Upay Account Number'}
            </label>
            <input
              type="text"
              value={payerAccount}
              onChange={e => setPayerAccount(e.target.value)}
              placeholder="01XXXXXXXXX"
              className="w-full px-4 py-3 bg-white text-slate-900 text-center text-sm font-mono font-bold rounded-sm focus:outline-none"
            />
            <p className="text-[11px] text-amber-300">
              {gatewayLang === 'bn'
                ? 'ইউসিবি উপায় ওয়ালেট দ্বারা নিরাপদ ট্রানজেকশন'
                : 'Secure Mobile Payment by UCB Fintech'}
            </p>
          </div>
        )}

        {step === 'otp' && (
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-white">
              {gatewayLang === 'bn' ? 'উপায় ওটিপি কোড (OTP)' : 'Upay OTP Verification Code'}
            </label>
            <input
              type="text"
              value={otp}
              onChange={e => setOtp(e.target.value)}
              maxLength={6}
              className="w-full px-4 py-3 bg-white text-slate-900 text-center text-lg font-mono tracking-widest font-bold rounded-sm focus:outline-none"
            />
          </div>
        )}

        {step === 'pin' && (
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-white">
              {gatewayLang === 'bn' ? 'উপায় গোপন পিন (PIN)' : 'Enter Upay 4-Digit PIN'}
            </label>
            <input
              type="password"
              value={pin}
              onChange={e => setPin(e.target.value)}
              maxLength={4}
              placeholder="••••"
              className="w-full px-4 py-3 bg-white text-slate-900 text-center text-xl font-mono tracking-widest font-bold rounded-sm focus:outline-none"
            />
          </div>
        )}

        {step === 'processing' && (
          <div className="py-6 space-y-3 text-center">
            <Loader2 className="w-10 h-10 text-[#FFC72C] animate-spin mx-auto" />
            <p className="text-sm font-bold text-white">
              {gatewayLang === 'bn' ? 'উপায় পেমেন্ট প্রসেসিং হচ্ছে...' : 'Processing Upay Payment...'}
            </p>
          </div>
        )}
      </div>

      <div className="px-8 py-5 bg-white space-y-4">
        {step !== 'processing' && (
          <div className="grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => cancelPaymentSession(token)}
              className="w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-sm text-xs font-bold transition-colors border border-slate-300"
            >
              {gatewayLang === 'bn' ? 'বাতিল' : 'Cancel'}
            </button>

            {step === 'input' && (
              <button
                type="button"
                onClick={() => setStep('otp')}
                className="w-full py-2.5 px-4 bg-[#FFC72C] hover:bg-[#e6b122] text-[#0C2340] rounded-sm text-xs font-black transition-colors"
              >
                {gatewayLang === 'bn' ? 'পরবর্তী' : 'Next'}
              </button>
            )}

            {step === 'otp' && (
              <button
                type="button"
                onClick={() => setStep('pin')}
                className="w-full py-2.5 px-4 bg-[#FFC72C] hover:bg-[#e6b122] text-[#0C2340] rounded-sm text-xs font-black transition-colors"
              >
                {gatewayLang === 'bn' ? 'নিশ্চিত করুন' : 'Confirm'}
              </button>
            )}

            {step === 'pin' && (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleProceedPayment}
                className="w-full py-2.5 px-4 bg-[#0C2340] hover:bg-[#163863] text-[#FFC72C] rounded-sm text-xs font-black transition-colors disabled:opacity-50"
              >
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : (gatewayLang === 'bn' ? 'পেমেন্ট সম্পন্ন করুন' : 'Complete Payment')}
              </button>
            )}
          </div>
        )}

        <div className="text-center space-y-1 pt-1">
          <div className="flex items-center justify-center gap-1.5 text-xs text-[#0C2340] font-bold">
            <Phone className="w-3.5 h-3.5 text-amber-500" />
            <span>16268</span>
          </div>
          <div className="text-[10px] text-slate-400">
            © 2026 UCB Fintech Company Limited, All Rights Reserved
          </div>
        </div>
      </div>
    </div>
  );

  // ---------------------------------------------------------------------------
  // 4. Nagad Gateway Interface (Vibrant Orange Portal #f7941d)
  // ---------------------------------------------------------------------------
  const renderNagadGateway = () => (
    <div className="w-full max-w-[480px] mx-auto bg-white rounded-sm shadow-2xl overflow-hidden border border-orange-200">
      <div className="py-4 text-center border-b border-slate-100 flex items-center justify-center bg-white">
        <NagadLogo size="lg" />
      </div>

      <div className="px-6 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-[#f7941d] text-white flex items-center justify-center font-black text-xs shrink-0">
            নগদ
          </div>
          <div className="text-left">
            <div className="text-xs font-bold text-slate-800">AmarDokan Online Store</div>
            <div className="text-[11px] text-slate-500 font-mono">Invoice #{orderNumber}</div>
          </div>
        </div>
        <div className="text-right">
          <span className="text-2xl font-black text-[#f7941d]">৳{total.toLocaleString()}</span>
        </div>
      </div>

      {/* Nagad Orange Middle Body (#f7941d) */}
      <div className="bg-[#f7941d] px-8 py-7 text-white text-center space-y-4">
        {errorMsg && (
          <div className="p-2.5 bg-white text-red-600 rounded text-xs font-bold flex items-center gap-2 text-left">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {step === 'input' && (
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-white">
              {gatewayLang === 'bn' ? 'আপনার নগদ অ্যাকাউন্ট নম্বর দিন' : 'Enter Your Nagad Account Number'}
            </label>
            <input
              type="text"
              value={payerAccount}
              onChange={e => setPayerAccount(e.target.value)}
              placeholder="01XXXXXXXXX"
              className="w-full px-4 py-3 bg-white text-slate-900 text-center text-sm font-mono font-bold rounded-sm focus:outline-none"
            />
            <p className="text-[11px] text-orange-100">
              {gatewayLang === 'bn' ? 'ডাক বিভাগের ডিজিটাল লেনদেন সেবা' : 'Bangladesh Post Office Digital Financial Service'}
            </p>
          </div>
        )}

        {step === 'otp' && (
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-white">
              {gatewayLang === 'bn' ? 'নগদ ওটিপি কোড (OTP)' : 'Nagad Verification Code (OTP)'}
            </label>
            <input
              type="text"
              value={otp}
              onChange={e => setOtp(e.target.value)}
              maxLength={6}
              className="w-full px-4 py-3 bg-white text-slate-900 text-center text-lg font-mono tracking-widest font-bold rounded-sm focus:outline-none"
            />
          </div>
        )}

        {step === 'pin' && (
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-white">
              {gatewayLang === 'bn' ? 'নগদ ৪-ডিজিট গোপন পিন' : 'Enter Nagad 4-Digit PIN'}
            </label>
            <input
              type="password"
              value={pin}
              onChange={e => setPin(e.target.value)}
              maxLength={4}
              placeholder="••••"
              className="w-full px-4 py-3 bg-white text-slate-900 text-center text-xl font-mono tracking-widest font-bold rounded-sm focus:outline-none"
            />
          </div>
        )}

        {step === 'processing' && (
          <div className="py-6 space-y-3 text-center">
            <Loader2 className="w-10 h-10 text-white animate-spin mx-auto" />
            <p className="text-sm font-bold text-white">
              {gatewayLang === 'bn' ? 'নগদ গেটওয়ে যাচাই করছে...' : 'Processing Nagad Payment...'}
            </p>
          </div>
        )}
      </div>

      <div className="px-8 py-5 bg-white space-y-4">
        {step !== 'processing' && (
          <div className="grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => cancelPaymentSession(token)}
              className="w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-sm text-xs font-bold transition-colors border border-slate-300"
            >
              {gatewayLang === 'bn' ? 'বাতিল' : 'Cancel'}
            </button>

            {step === 'input' && (
              <button
                type="button"
                onClick={() => setStep('otp')}
                className="w-full py-2.5 px-4 bg-[#f7941d] hover:bg-[#e07f0f] text-white rounded-sm text-xs font-bold transition-colors"
              >
                {gatewayLang === 'bn' ? 'পরবর্তী' : 'Next'}
              </button>
            )}

            {step === 'otp' && (
              <button
                type="button"
                onClick={() => setStep('pin')}
                className="w-full py-2.5 px-4 bg-[#f7941d] hover:bg-[#e07f0f] text-white rounded-sm text-xs font-bold transition-colors"
              >
                {gatewayLang === 'bn' ? 'নিশ্চিত করুন' : 'Confirm'}
              </button>
            )}

            {step === 'pin' && (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleProceedPayment}
                className="w-full py-2.5 px-4 bg-[#f7941d] hover:bg-[#e07f0f] text-white rounded-sm text-xs font-bold transition-colors disabled:opacity-50"
              >
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : (gatewayLang === 'bn' ? 'পেমেন্ট সম্পন্ন করুন' : 'Complete Payment')}
              </button>
            )}
          </div>
        )}

        <div className="text-center space-y-1 pt-1">
          <div className="flex items-center justify-center gap-1.5 text-xs text-[#f7941d] font-bold">
            <Phone className="w-3.5 h-3.5" />
            <span>16167</span>
          </div>
          <div className="text-[10px] text-slate-400">
            © 2026 Bangladesh Post Office, Nagad Digital Service
          </div>
        </div>
      </div>
    </div>
  );

  // ---------------------------------------------------------------------------
  // 5. SSLCommerz Multi-Channel Gateway
  // ---------------------------------------------------------------------------
  const renderSSLCommerzGateway = () => (
    <div className="w-full max-w-xl mx-auto bg-white rounded-lg shadow-2xl overflow-hidden border border-slate-200">
      <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
        <div className="flex items-center gap-2 bg-white/95 px-2.5 py-1 rounded-lg shadow-xs">
          <SslcommerzLogo size="md" />
        </div>
        <div className="text-right">
          <span className="text-xl font-black text-emerald-400">৳{total.toLocaleString()}</span>
          <span className="text-[10px] text-slate-400 block font-mono">Invoice #{orderNumber}</span>
        </div>
      </div>

      <div className="flex border-b border-slate-200 bg-slate-50 text-xs font-bold">
        <button
          type="button"
          onClick={() => setActiveTab('cards')}
          className={`flex-1 py-3 px-4 text-center border-b-2 flex items-center justify-center gap-2 ${
            activeTab === 'cards' ? 'border-blue-600 text-blue-600 bg-white' : 'border-transparent text-slate-500'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>{gatewayLang === 'bn' ? 'ভিসা / মাস্টারকার্ড' : 'Cards'}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('mobile')}
          className={`flex-1 py-3 px-4 text-center border-b-2 flex items-center justify-center gap-2 ${
            activeTab === 'mobile' ? 'border-blue-600 text-blue-600 bg-white' : 'border-transparent text-slate-500'
          }`}
        >
          <Smartphone className="w-4 h-4" />
          <span>{gatewayLang === 'bn' ? 'মোবাইল ওয়ালেট' : 'Mobile Banking'}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('netbanking')}
          className={`flex-1 py-3 px-4 text-center border-b-2 flex items-center justify-center gap-2 ${
            activeTab === 'netbanking' ? 'border-blue-600 text-blue-600 bg-white' : 'border-transparent text-slate-500'
          }`}
        >
          <Building className="w-4 h-4" />
          <span>{gatewayLang === 'bn' ? 'ইন্টারনেট ব্যাংকিং' : 'Net Banking'}</span>
        </button>
      </div>

      <div className="p-6 space-y-4 text-xs">
        {activeTab === 'cards' && (
          <div className="space-y-3">
            <div>
              <label className="block text-slate-700 font-bold mb-1">
                {gatewayLang === 'bn' ? 'কার্ড নম্বর' : 'Card Number'}
              </label>
              <input
                type="text"
                value={cardNumber}
                onChange={e => setCardNumber(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded font-mono font-bold"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  {gatewayLang === 'bn' ? 'মেয়াদ (MM/YY)' : 'Expiry (MM/YY)'}
                </label>
                <input
                  type="text"
                  value={cardExpiry}
                  onChange={e => setCardExpiry(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded font-mono text-center font-bold"
                />
              </div>
              <div>
                <label className="block text-slate-700 font-bold mb-1">CVV / CVC</label>
                <input
                  type="password"
                  value={cardCvv}
                  onChange={e => setCardCvv(e.target.value)}
                  maxLength={4}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded font-mono text-center font-bold"
                />
              </div>
            </div>
            <div>
              <label className="block text-slate-700 font-bold mb-1">
                {gatewayLang === 'bn' ? 'কার্ডহোল্ডারের নাম' : 'Cardholder Name'}
              </label>
              <input
                type="text"
                value={cardHolder}
                onChange={e => setCardHolder(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded font-bold"
              />
            </div>
          </div>
        )}

        {activeTab === 'mobile' && (
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 border border-pink-400 bg-pink-50 rounded text-center cursor-pointer font-bold text-pink-700 flex flex-col items-center gap-1">
              <BkashLogo size="sm" />
            </div>
            <div className="p-3 border border-orange-400 bg-orange-50 rounded text-center cursor-pointer font-bold text-orange-700 flex flex-col items-center gap-1">
              <NagadLogo size="sm" />
            </div>
            <div className="p-3 border border-purple-400 bg-purple-50 rounded text-center cursor-pointer font-bold text-purple-700 flex flex-col items-center gap-1">
              <RocketLogo size="sm" />
            </div>
          </div>
        )}

        {activeTab === 'netbanking' && (
          <div className="grid grid-cols-2 gap-3">
            <div className="p-2.5 border rounded text-center font-bold text-slate-700 bg-slate-50">City Bank Citytouch</div>
            <div className="p-2.5 border rounded text-center font-bold text-slate-700 bg-slate-50">Islami Bank Cellfin</div>
            <div className="p-2.5 border rounded text-center font-bold text-slate-700 bg-slate-50">BRAC Bank Astha</div>
            <div className="p-2.5 border rounded text-center font-bold text-slate-700 bg-slate-50">EBL Skybanking</div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={() => cancelPaymentSession(token)}
            className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded font-bold"
          >
            {gatewayLang === 'bn' ? 'বাতিল' : 'Cancel'}
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleProceedPayment}
            className="py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded font-bold flex items-center justify-center gap-1"
          >
            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : `Pay ৳${total.toLocaleString()}`}
          </button>
        </div>
      </div>
    </div>
  );

  // ---------------------------------------------------------------------------
  // 6. Bangla QR Interface
  // ---------------------------------------------------------------------------
  const renderBanglaQrGateway = () => (
    <div className="w-full max-w-[480px] mx-auto bg-white rounded-lg shadow-2xl overflow-hidden border border-emerald-200">
      <div className="bg-emerald-700 text-white p-5 text-center">
        <div className="inline-flex items-center justify-center gap-2 mb-2 bg-white px-3 py-1.5 rounded-lg shadow-sm">
          <BanglaQrLogo size="md" />
        </div>
        <p className="text-xs text-emerald-100">
          {gatewayLang === 'bn' ? 'ইন্টারঅপারেবল ন্যাশনাল কিউআর পেমেন্ট' : 'Interoperable National QR Payment'}
        </p>
        <div className="text-2xl font-black mt-2">৳{total.toLocaleString()}</div>
      </div>

      <div className="p-6 text-center space-y-4 text-xs">
        <div className="w-48 h-48 bg-white border-2 border-dashed border-emerald-500 rounded-xl mx-auto p-3 flex flex-col items-center justify-center shadow-inner">
          <QrCode className="w-36 h-36 text-slate-800" />
          <span className="text-[10px] font-mono font-bold text-emerald-700 mt-1">EMVCo Bangla QR</span>
        </div>

        <div className="flex items-center justify-center gap-1.5 text-amber-700 font-bold">
          <Clock className="w-4 h-4" />
          <span>
            {gatewayLang === 'bn' ? 'মেয়াদ বাকি:' : 'Expires in:'} {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
          </span>
        </div>

        <p className="text-slate-600 leading-relaxed text-[11px]">
          {gatewayLang === 'bn'
            ? 'যেকোনো ব্যাংক বা এমএফএস অ্যাপ (Cellfin, Citytouch, bKash, Nagad, Upay) দিয়ে কিউআর স্ক্যান করুন।'
            : 'Scan with any supported Banking or MFS app (Cellfin, bKash, Nagad, Upay).'}
        </p>

        <div className="grid grid-cols-2 gap-3 pt-2">
          <button
            type="button"
            onClick={() => cancelPaymentSession(token)}
            className="py-2.5 px-4 bg-slate-100 text-slate-700 rounded font-bold"
          >
            {gatewayLang === 'bn' ? 'বাতিল' : 'Cancel'}
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleProceedPayment}
            className="py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-bold flex items-center justify-center gap-1"
          >
            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : (gatewayLang === 'bn' ? 'পেমেন্ট নিশ্চিত করুন' : 'Verify Payment')}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#4a4d52] py-8 px-4 flex flex-col justify-center items-center">
      {/* Top simulated external browser / gateway redirect bar */}
      {renderBrowserUrlBar()}

      {/* Official Gateway Network Header */}
      <div className="text-center mb-4">
        <h1 className="text-sm font-semibold text-emerald-300 tracking-wide">
          {gwCode === 'bkash'
            ? 'bKash Tokenized Checkout (developer.bka.sh) · Official Merchant Gateway'
            : gwCode === 'nagad'
            ? 'Post Office Nagad Digital Payment Portal · Merchant API'
            : gwCode === 'rocket'
            ? 'Dutch-Bangla Bank Rocket Payment Gateway · DBBL MFS'
            : gwCode === 'upay'
            ? 'UCB Upay Direct Payment Gateway · UCB Fintech API'
            : 'AmarDokan Verified Merchant Payment Gateway Network'}
        </h1>
        <p className="text-[11px] text-slate-300 font-mono mt-0.5">
          {gatewayLang === 'bn' ? 'বাংলাদেশ ব্যাংক অনুমোদিত সিকিউর পেমেন্ট হাব' : 'Bangladesh Bank Authorized Payment Hub'}
        </p>
      </div>

      {/* Gateway Body based on gwCode */}
      <div className="w-full flex justify-center">
        {gwCode === 'bkash' && renderBkashGateway()}
        {gwCode === 'nagad' && renderNagadGateway()}
        {gwCode === 'rocket' && renderRocketGateway()}
        {gwCode === 'upay' && renderUpayGateway()}
        {gwCode === 'sslcommerz' && renderSSLCommerzGateway()}
        {gwCode === 'bangla_qr' && renderBanglaQrGateway()}
        {gwCode !== 'bkash' &&
          gwCode !== 'nagad' &&
          gwCode !== 'rocket' &&
          gwCode !== 'upay' &&
          gwCode !== 'sslcommerz' &&
          gwCode !== 'bangla_qr' &&
          renderSSLCommerzGateway()}
      </div>
    </div>
  );
};
