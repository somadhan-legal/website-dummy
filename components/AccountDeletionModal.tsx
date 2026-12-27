import React, { useState, useEffect, useId, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { companyInfo } from '../lib/companyInfo';
import {
  ACCOUNT_DELETION_REASON_MAX,
  submitAccountDeletionRequest,
  type AccountDeletionError,
  type AccountDeletionRole,
} from '../lib/accountDeletion';

interface AccountDeletionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type Role = AccountDeletionRole | '';
type FieldErrors = Partial<Record<'fullName' | 'contact' | 'email' | 'phone', string>>;

const emptyForm = { fullName: '', email: '', phone: '', role: '' as Role, reason: '' };
const inputBase = 'w-full px-4 py-3 rounded-xl border text-slate-900 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all';
const inputState = (hasError: boolean) => (hasError ? 'border-red-300 bg-red-50' : 'border-slate-200 bg-white');

const AccountDeletionModal: React.FC<AccountDeletionModalProps> = ({ isOpen, onClose }) => {
  const { language } = useLanguage();
  const bn = language === 'bn';
  const ids = useId();
  const fieldId = (name: string) => `${ids}-${name}`;

  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [submitError, setSubmitError] = useState<AccountDeletionError | null>(null);

  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!isOpen || !element) return;
    const previous = document.body.style.overflow;
    element.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      element.close();
      document.body.style.overflow = previous;
    };
  }, [isOpen]);

  const focusError = useRef(false);
  useEffect(() => {
    if (focusError.current) {
      focusError.current = false;
      dialog.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    } else if (isSuccess) {
      dialog.current?.querySelector<HTMLElement>('h3')?.focus();
    }
  }, [isSuccess, errors]);

  const normalizedPhone = () => form.phone.trim().replace(/[\s-]/g, '');

  const validateForm = () => {
    const newErrors: FieldErrors = {};
    const email = form.email.trim();
    const phone = normalizedPhone();
    if (!form.fullName.trim()) {
      newErrors.fullName = bn ? 'নাম আবশ্যক' : 'Name is required';
    }
    if (form.fullName.trim().length === 1) {
      newErrors.fullName = bn ? 'অন্তত দুই অক্ষরের নাম লিখুন' : 'Enter at least two characters';
    }
    if (!email && !phone) {
      newErrors.contact = bn
        ? 'অ্যাকাউন্টে ব্যবহৃত ইমেইল বা ফোন নম্বর, অন্তত একটি দিন'
        : 'Enter the email or phone number on your account (at least one)';
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = bn ? 'সঠিক ইমেইল ঠিকানা দিন' : 'Enter a valid email address';
    }
    if (phone && !/^(\+?880)?0?1[3-9]\d{8}$/.test(phone)) {
      newErrors.phone = bn ? 'সঠিক বাংলাদেশি ফোন নম্বর দিন' : 'Enter a valid Bangladeshi phone number';
    }
    focusError.current = Object.keys(newErrors).length > 0;
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || !validateForm()) return;

    setIsSubmitting(true);
    setSubmitError(null);

    const error = await submitAccountDeletionRequest({
      fullName: form.fullName.trim(),
      email: form.email.trim() || undefined,
      phone: normalizedPhone() || undefined,
      role: form.role || undefined,
      reason: form.reason.trim() || undefined,
    });

    if (error) {
      setSubmitError(error);
    } else {
      setIsSuccess(true);
    }

    setIsSubmitting(false);
  };

  const submitErrorText = submitError === 'rate_limited'
    ? (bn ? 'অল্প সময়ে অনেকবার চেষ্টা করা হয়েছে। কয়েক মিনিট পর আবার চেষ্টা করুন, অথবা' : 'Too many attempts in a short time. Please try again in a few minutes, or')
    : submitError === 'invalid'
      ? (bn ? 'কিছু তথ্য গ্রহণ করা যায়নি। তথ্যগুলো যাচাই করে আবার চেষ্টা করুন, অথবা' : 'Some details could not be accepted. Please check them and try again, or')
      : (bn ? 'আপনার অনুরোধ পাঠানো যায়নি। আবার চেষ্টা করুন, অথবা' : 'We could not send your request. Please try again, or');

  const setField = (name: keyof typeof emptyForm, value: string) => {
    setForm(f => ({ ...f, [name]: value }));
    setErrors(prev => {
      const next = { ...prev };
      if (name === 'fullName') delete next.fullName;
      if (name === 'email') { delete next.email; delete next.contact; }
      if (name === 'phone') { delete next.phone; delete next.contact; }
      return next;
    });
  };

  const fieldError = (name: keyof FieldErrors) => errors[name] ? (
    <p id={fieldId(`${name}-error`)} className="flex items-center gap-1 text-red-500 text-xs mt-1">
      <AlertCircle className="w-3 h-3 shrink-0" aria-hidden="true" /> {errors[name]}
    </p>
  ) : null;

  const describedBy = (...names: (keyof FieldErrors)[]) =>
    names.filter(n => errors[n]).map(n => fieldId(`${n}-error`)).join(' ') || undefined;

  const roles: { value: AccountDeletionRole; en: string; bn: string }[] = [
    { value: 'CLIENT', en: 'Client', bn: 'ক্লায়েন্ট' },
    { value: 'LAWYER', en: 'Lawyer', bn: 'আইনজীবী' },
    { value: 'UNKNOWN', en: 'Not sure', bn: 'নিশ্চিত নই' },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <dialog ref={dialog} onCancel={onClose} aria-labelledby="account-deletion-title"
          className="fixed inset-0 m-auto h-dvh max-h-none w-screen max-w-none bg-transparent p-4 backdrop:bg-transparent open:flex items-center justify-center sm:p-6 md:p-12">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: "spring", duration: 0.5, bounce: 0.3 }}
            className="relative max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto overscroll-contain bg-white rounded-2xl shadow-2xl"
          >
            {/* Close Button */}
            <button
              onClick={onClose}
              aria-label={bn ? 'বন্ধ করুন' : 'Close'}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors z-10"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="p-6 sm:p-8">
              {isSuccess ? (
                <div className="text-center py-8">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", duration: 0.6, bounce: 0.5 }}
                    className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6"
                  >
                    <CheckCircle2 className="w-10 h-10 text-green-600" />
                  </motion.div>
                  <h3 tabIndex={-1} id="account-deletion-title" className={`font-serif text-2xl text-slate-900 mb-3 ${bn ? 'leading-[1.4]' : ''}`}>
                    {bn ? 'অনুরোধ পেয়েছি' : 'Request received'}
                  </h3>
                  <p className="text-slate-500 text-base mb-8 max-w-sm mx-auto leading-relaxed">
                    {bn
                      ? 'আপনার অনুরোধটি যাচাইয়ের জন্য পাঠানো হয়েছে। অ্যাকাউন্ট এখনো মুছে ফেলা হয়নি।'
                      : "Your request is queued for review. Your account has not been deleted."}
                    {' '}
                    <Link to="/privacy" onClick={onClose} className="text-brand-600 underline underline-offset-4">{bn ? 'প্রক্রিয়ার বিস্তারিত জানতে প্রকাশিত গোপনীয়তা নীতি পড়ুন।' : 'Read the published Privacy Policy for process details.'}</Link>
                  </p>
                  <button
                    onClick={onClose}
                    className="w-full py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold transition-colors"
                  >
                    {bn ? 'বন্ধ করুন' : 'Close'}
                  </button>
                </div>
              ) : (
                <>
                  <div className="mb-6">
                    <h3 tabIndex={-1} id="account-deletion-title" className={`font-serif text-2xl text-slate-900 mb-2 ${bn ? 'leading-[1.4]' : ''}`}>
                      {bn ? 'অ্যাকাউন্ট মুছে ফেলার অনুরোধ' : 'Account Deletion Request'}
                    </h3>
                    <p className="text-slate-500 text-sm">
                      {bn
                        ? 'আপনার অ্যাকাউন্ট মুছে ফেলার অনুরোধ করতে নিচের ফর্মটি পূরণ করুন।'
                        : 'Fill out the form below to request account deletion.'}
                      {' '}
                      <Link to="/privacy" onClick={onClose} className="text-brand-600 underline underline-offset-4">{bn ? 'প্রক্রিয়ার বিস্তারিত জানতে প্রকাশিত গোপনীয়তা নীতি পড়ুন।' : 'Read the published Privacy Policy for process details.'}</Link>
                    </p>
                  </div>

                  <form onSubmit={handleSubmit} noValidate className="space-y-4">
                    {/* Full Name */}
                    <div>
                      <label htmlFor={fieldId('fullName')} className="block text-sm font-medium text-slate-700 mb-1.5">
                        {bn ? 'পুরো নাম' : 'Full Name'} <span className="text-red-500" aria-hidden="true">*</span>
                      </label>
                      <input
                        id={fieldId('fullName')}
                        type="text"
                        autoComplete="name"
                        required
                        maxLength={100}
                        value={form.fullName}
                        onChange={(e) => setField('fullName', e.target.value)}
                        aria-invalid={errors.fullName ? true : undefined}
                        aria-describedby={describedBy('fullName')}
                        placeholder={bn ? 'আপনার পুরো নাম' : 'Your full name'}
                        className={`${inputBase} ${inputState(!!errors.fullName)}`}
                      />
                      {fieldError('fullName')}
                    </div>

                    {/* Email or phone: at least one */}
                    <div className="space-y-3">
                      <p id={fieldId('contact-hint')} className="text-xs text-slate-500">
                        {bn
                          ? 'অ্যাকাউন্টে ব্যবহৃত ইমেইল বা ফোন নম্বর দিন (অন্তত একটি)। এখানেই আমরা নিশ্চিতকরণ পাঠাব।'
                          : 'Enter the email or phone number on your account (at least one). We will confirm there.'}
                      </p>
                      <div>
                        <label htmlFor={fieldId('email')} className="block text-sm font-medium text-slate-700 mb-1.5">
                          {bn ? 'ইমেইল' : 'Email'}
                        </label>
                        <input
                          id={fieldId('email')}
                          type="email"
                          inputMode="email"
                          autoComplete="email"
                          maxLength={254}
                          value={form.email}
                          onChange={(e) => setField('email', e.target.value)}
                          aria-invalid={errors.email || errors.contact ? true : undefined}
                          aria-describedby={[fieldId('contact-hint'), describedBy('email', 'contact')].filter(Boolean).join(' ')}
                          placeholder="you@example.com"
                          className={`${inputBase} ${inputState(!!(errors.email || errors.contact))}`}
                        />
                        {fieldError('email')}
                      </div>
                      <div>
                        <label htmlFor={fieldId('phone')} className="block text-sm font-medium text-slate-700 mb-1.5">
                          {bn ? 'ফোন নম্বর' : 'Phone Number'}
                        </label>
                        <input
                          id={fieldId('phone')}
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel"
                          maxLength={20}
                          value={form.phone}
                          onChange={(e) => setField('phone', e.target.value)}
                          aria-invalid={errors.phone || errors.contact ? true : undefined}
                          aria-describedby={[fieldId('contact-hint'), describedBy('phone', 'contact')].filter(Boolean).join(' ')}
                          placeholder={bn ? '+৮৮০ ১XXX-XXXXXX' : '+880 1XXX-XXXXXX'}
                          className={`${inputBase} ${inputState(!!(errors.phone || errors.contact))}`}
                        />
                        {fieldError('phone')}
                      </div>
                      {fieldError('contact')}
                    </div>

                    {/* Role (optional) */}
                    <fieldset>
                      <legend className="block text-sm font-medium text-slate-700 mb-1.5">
                        {bn ? 'আপনি সমাধান ব্যবহার করেন (ঐচ্ছিক)' : 'You use Somadhan as (optional)'}
                      </legend>
                      <div className="grid grid-cols-3 gap-2">
                        {roles.map(role => (
                          <label
                            key={role.value}
                            className={`flex cursor-pointer items-center justify-center rounded-xl border px-2 py-2.5 text-center text-sm transition-colors focus-within:ring-2 focus-within:ring-brand-500/30 ${form.role === role.value ? 'border-brand-500 bg-brand-50 text-brand-700 font-medium' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'}`}
                          >
                            <input
                              type="radio"
                              name={fieldId('role')}
                              value={role.value}
                              checked={form.role === role.value}
                              onChange={() => setField('role', role.value)}
                              className="sr-only"
                            />
                            {bn ? role.bn : role.en}
                          </label>
                        ))}
                      </div>
                    </fieldset>

                    {/* Reason (Optional) */}
                    <div>
                      <label htmlFor={fieldId('reason')} className="block text-sm font-medium text-slate-700 mb-1.5">
                        {bn ? 'কারণ (ঐচ্ছিক)' : 'Reason (Optional)'}
                      </label>
                      <textarea
                        id={fieldId('reason')}
                        value={form.reason}
                        maxLength={ACCOUNT_DELETION_REASON_MAX}
                        onChange={(e) => setField('reason', e.target.value)}
                        placeholder={bn ? 'অ্যাকাউন্ট মুছে ফেলার কারণ (ঐচ্ছিক)' : 'Reason for account deletion (optional)'}
                        rows={2}
                        className={`${inputBase} ${inputState(false)} resize-none`}
                      />
                    </div>

                    {/* Error Message */}
                    {submitError && (
                      <div role="alert" className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-xl">
                        <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" aria-hidden="true" />
                        <p className="text-red-600 text-sm">
                          {submitErrorText}{' '}
                          {bn ? 'আপনার নাম ও অ্যাকাউন্টের ইমেইল বা ফোন নম্বরসহ ' : 'email your name and the email or phone number on your account to '}
                          <a href={`mailto:${companyInfo.privacyEmail}`} className="font-medium underline underline-offset-4">{companyInfo.privacyEmail}</a>
                          {bn ? ' ঠিকানায় ইমেইল করুন।' : '.'}
                        </p>
                      </div>
                    )}

                    {/* Notice */}
                    <div className="bg-red-50/50 border border-red-100 rounded-xl p-3 mt-2">
                      <p className="text-red-800 text-xs font-medium">
                        {bn ? 'সতর্কতা: মুছে ফেলা সম্পন্ন হলে তা পূর্বাবস্থায় ফেরানো সম্ভব নয়।' : 'Warning: Deletion is irreversible once completed.'}
                      </p>
                    </div>

                    {/* Submit Button */}
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      aria-busy={isSubmitting || undefined}
                      className="w-full flex items-center justify-center gap-2 px-6 py-3.5 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white rounded-xl font-semibold text-sm transition-all hover:shadow-lg hover:shadow-red-600/20 active:scale-[0.98]"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                          {bn ? 'পাঠানো হচ্ছে...' : 'Sending...'}
                        </>
                      ) : (
                        bn ? 'অনুরোধ পাঠান' : 'Send Request'
                      )}
                    </button>
                  </form>
                </>
              )}
            </div>
          </motion.div>
        </dialog>
      )}
    </AnimatePresence>
  );
};

export default AccountDeletionModal;
