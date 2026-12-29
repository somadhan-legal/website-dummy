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
  deletionContact,
} from '../lib/accountDeletion';

interface AccountDeletionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const emptyForm = { contact: '', reason: '' };
const inputBase = 'w-full px-4 py-3 rounded-xl border text-slate-900 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all';
const inputState = (hasError: boolean) => (hasError ? 'border-red-300 bg-red-50' : 'border-slate-200 bg-white');

const AccountDeletionModal: React.FC<AccountDeletionModalProps> = ({ isOpen, onClose }) => {
  const { language } = useLanguage();
  const bn = language === 'bn';
  const ids = useId();
  const fieldId = (name: string) => `${ids}-${name}`;

  const [form, setForm] = useState(emptyForm);
  const [invalidContact, setInvalidContact] = useState(false);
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

  useEffect(() => {
    if (isSuccess) {
      dialog.current?.querySelector<HTMLElement>('h3')?.focus();
    }
  }, [isSuccess]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const contact = deletionContact(form.contact);
    if (!contact) {
      setInvalidContact(true);
      dialog.current?.querySelector('input')?.focus();
      return;
    }
    setIsSubmitting(true);
    setSubmitError(null);

    const error = await submitAccountDeletionRequest({
      ...contact,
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
                    <div>
                      <label htmlFor={fieldId('contact')} className="block text-sm font-medium text-slate-700 mb-1.5">
                        {bn ? 'অ্যাকাউন্টের ইমেইল বা ফোন নম্বর' : 'Registered email or phone number'}
                        <span className="text-red-500" aria-hidden="true"> *</span>
                      </label>
                      <input
                        id={fieldId('contact')} type="text" required maxLength={254}
                        autoComplete="username" autoCapitalize="none" spellCheck={false}
                        value={form.contact}
                        onChange={e => {
                          setForm({ ...form, contact: e.target.value });
                          setInvalidContact(false);
                        }}
                        aria-invalid={invalidContact}
                        aria-describedby={invalidContact ? fieldId('contact-error') : undefined}
                        className={`${inputBase} ${inputState(invalidContact)}`}
                      />
                      {invalidContact && (
                        <p id={fieldId('contact-error')} role="alert" className="text-red-500 text-xs mt-1">
                          {bn ? 'সঠিক ইমেইল বা বাংলাদেশি মোবাইল নম্বর দিন।' : 'Enter a valid email or Bangladeshi mobile number.'}
                        </p>
                      )}
                    </div>

                    {/* Reason (Optional) */}
                    <div>
                      <label htmlFor={fieldId('reason')} className="block text-sm font-medium text-slate-700 mb-1.5">
                        {bn ? 'কারণ (ঐচ্ছিক)' : 'Reason (Optional)'}
                      </label>
                      <textarea
                        id={fieldId('reason')}
                        value={form.reason}
                        maxLength={ACCOUNT_DELETION_REASON_MAX}
                        onChange={(e) => setForm({ ...form, reason: e.target.value })}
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
                          {bn ? 'অ্যাকাউন্টের ইমেইল বা ফোন নম্বরসহ ' : 'send the email or phone number on your account to '}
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
