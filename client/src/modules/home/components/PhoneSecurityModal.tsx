import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ShieldCheck, Smartphone, X, KeyRound, Coins } from 'lucide-react';
import { useAppStore } from '../../../store/useAppStore';
import { toPersianDigits } from '../../../utils/format';

export function PhoneSecurityModal() {
  const { isPhoneModalOpen, closePhoneModal, verifyPhoneNumber } = useAppStore();
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');

  const handleSendOtp = () => {
    const clean = phone.replace(/[^\d]/g, '');
    if (!/^09\d{9}$/.test(clean)) {
      setError('لطفاً شماره موبایل معتبر ۱۱ رقمی (شروع با ۰۹) وارد کنید.');
      return;
    }
    setError('');
    setStep('otp');
  };

  const handleConfirmOtp = () => {
    const cleanOtp = otp.replace(/[^\d]/g, '');
    if (cleanOtp.length < 4) {
      setError('کد تایید ۴ رقمی را وارد کنید (در نسخه تست مثلاً ۱۲۳۴).');
      return;
    }
    setError('');
    verifyPhoneNumber(phone.replace(/[^\d]/g, ''));
    setStep('phone');
    setPhone('');
    setOtp('');
  };

  return (
    <AnimatePresence>
      {isPhoneModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.92, opacity: 0, y: 16 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.92, opacity: 0, y: 16 }}
            className="w-full max-w-[390px] hm-card-elevated rounded-3xl p-5 relative"
          >
            <button
              type="button"
              onClick={closePhoneModal}
              className="absolute top-4 left-4 w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-slate-400 hover:text-white"
              aria-label="بستن"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex flex-col items-center text-center">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500/25 to-emerald-700/10 border border-emerald-400/35 flex items-center justify-center mb-3">
                <ShieldCheck className="w-7 h-7 text-emerald-400" />
              </div>
              <h3 className="text-base font-black text-white">حساب خود را ایمن کنید</h3>
              <p className="text-xs text-slate-400 mt-1.5 leading-5">
                با ثبت شماره موبایل، سکه‌ها، سطح و آیتم‌های شما همیشه ذخیره می‌مانند و در هر دستگاهی قابل بازیابی هستند.
              </p>

              <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F6CF5D]/15 border border-[#F6CF5D]/30 text-[#F6CF5D] text-xs font-bold">
                <Coins className="w-3.5 h-3.5" />
                <span>هدیه تایید حساب: ۱,۰۰۰ سکه رایگان</span>
              </div>
            </div>

            {step === 'phone' ? (
              <div className="mt-5 space-y-3">
                <label className="block text-xs font-bold text-slate-300">شماره موبایل</label>
                <div className="relative">
                  <Smartphone className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="09123456789"
                    maxLength={11}
                    className="w-full bg-[#0A0E1A] border border-white/15 focus:border-[#F6CF5D] rounded-2xl pr-10 pl-4 py-3 text-sm text-white text-left outline-none transition"
                  />
                </div>
                {error && <p className="text-xs text-rose-400 font-semibold">{error}</p>}
                <button
                  type="button"
                  onClick={handleSendOtp}
                  className="w-full hm-btn-gold rounded-2xl py-3 text-sm"
                >
                  ارسال کد تایید
                </button>
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300 font-bold">
                    کد ارسال‌شده به {toPersianDigits(phone)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setStep('phone')}
                    className="text-[#F6CF5D] font-bold"
                  >
                    تغییر شماره
                  </button>
                </div>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="1234"
                    maxLength={6}
                    className="w-full bg-[#0A0E1A] border border-white/15 focus:border-[#F6CF5D] rounded-2xl pr-10 pl-4 py-3 text-center tracking-[0.5em] text-base font-bold text-white outline-none transition"
                  />
                </div>
                <p className="text-[11px] text-slate-400 text-center">
                  در حالت پیش‌نمایش هر کد ۴ رقمی (مثل ۱۲۳۴) پذیرفته می‌شود.
                </p>
                {error && <p className="text-xs text-rose-400 font-semibold">{error}</p>}
                <button
                  type="button"
                  onClick={handleConfirmOtp}
                  className="w-full hm-btn-gold rounded-2xl py-3 text-sm"
                >
                  تایید و دریافت ۱,۰۰۰ سکه
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
