import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Briefcase, CalendarCheck, Check, GraduationCap, Languages, MapPin, Phone, RefreshCw, Scale, Star } from 'lucide-react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { useLanguage } from '../contexts/LanguageContext';
import { useLawyerProfile } from '../hooks/useLawyerProfile';
import { useDocumentMeta } from '../lib/useDocumentMeta';
import { initializeAnalytics, trackCTAClick } from '../lib/analytics';
import { companyInfo } from '../lib/companyInfo';
import type { LawyerExperience, LawyerPackage, LawyerProfile } from '../lib/lawyerProfile';
import Navbar from './Navbar';

const PLAY_STORE_URL = `${companyInfo.androidAppUrl}&hl=en`;
const VISIBLE_DISCIPLINES = 10;

function formatNumber(value: number, bn: boolean) {
  return new Intl.NumberFormat(bn ? 'bn-BD' : 'en-US', { maximumFractionDigits: 2 }).format(value);
}

function formatMoney(value: string | number, bn: boolean) {
  return `৳${formatNumber(Number(value), bn)}`;
}

function formatMonth(value: string, bn: boolean) {
  return new Intl.DateTimeFormat(bn ? 'bn-BD' : 'en-US', { year: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(value));
}

function getExperiencePeriod(item: LawyerExperience, bn: boolean) {
  const start = item.startDate ? formatMonth(item.startDate, bn) : '';
  let end = item.endDate ? formatMonth(item.endDate, bn) : '';
  if (item.isCurrent) end = bn ? 'বর্তমান' : 'Present';
  return [start, end].filter(Boolean).join(' – ');
}

// Empty when the fee is decided by discussion, so no price is shown.
function getPackagePrice(item: LawyerPackage, bn: boolean) {
  if (item.price === null || item.pricingType === 'discussion') return '';
  return formatMoney(item.price, bn);
}

function getInitials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]).join('').toUpperCase();
}

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
    <h2 className="mb-4 text-lg font-semibold text-slate-900">{title}</h2>
    {children}
  </section>
);

const Avatar: React.FC<{ name: string; image: string | null }> = ({ name, image }) => {
  const [failed, setFailed] = useState(false);
  const size = 'h-28 w-28 shrink-0 rounded-2xl sm:h-36 sm:w-36';
  if (!image || failed) {
    return <div aria-hidden="true" className={`${size} flex items-center justify-center bg-brand-50 text-4xl font-semibold text-brand-600`}>{getInitials(name)}</div>;
  }
  return <img src={image} alt={name} referrerPolicy="no-referrer" onError={() => setFailed(true)} className={`${size} bg-brand-50 object-cover object-top`} />;
};

// "Call Now" when the lawyer can take an instant call right now, otherwise "Book Now".
// Both open the Play Store, because calls and bookings happen in the app.
const ContactButton: React.FC<{ lawyer: LawyerProfile; bn: boolean; location: string }> = ({ lawyer, bn, location }) => {
  const canCall = Boolean(lawyer.availability?.isInstantCallAvailable && !lawyer.availability.isAnotherCall);
  const Icon = canCall ? Phone : CalendarCheck;
  let label = bn ? 'বুক করুন' : 'Book Now';
  if (canCall) label = bn ? 'কল করুন' : 'Call Now';

  return (
    <a
      href={PLAY_STORE_URL}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => trackCTAClick(canCall ? 'lawyer_call_now' : 'lawyer_book_now', location)}
      className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-brand-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
      {label}
    </a>
  );
};

const LawyerDetails: React.FC<{ lawyer: LawyerProfile; bn: boolean }> = ({ lawyer, bn }) => {
  const [showAllDisciplines, setShowAllDisciplines] = useState(false);
  const name = lawyer.fullName || (bn ? 'আইনজীবী' : 'Lawyer');
  const subtitle = [lawyer.jobTitle, lawyer.organization].filter(Boolean).join(' · ');
  const disciplines = showAllDisciplines ? lawyer.disciplines : lawyer.disciplines.slice(0, VISIBLE_DISCIPLINES);
  const hiddenDisciplines = lawyer.disciplines.length - VISIBLE_DISCIPLINES;
  // The API sends the oldest entry first.
  const experience = [...lawyer.experience].reverse();
  const education = [...lawyer.education].reverse();

  const stats: { label: string; value: string }[] = [];
  if (lawyer.yearsOfExperience) stats.push({ label: bn ? 'বছরের অভিজ্ঞতা' : lawyer.yearsOfExperience === 1 ? 'Year of experience' : 'Years of experience', value: formatNumber(lawyer.yearsOfExperience, bn) });
  if (lawyer.totalSessions) stats.push({ label: bn ? 'সেশন' : 'Sessions', value: formatNumber(lawyer.totalSessions, bn) });
  if (lawyer.ratingAverage && lawyer.totalReviews) {
    stats.push({
      label: bn ? `রেটিং (${formatNumber(lawyer.totalReviews, bn)}টি রিভিউ)` : `Rating (${lawyer.totalReviews} ${lawyer.totalReviews === 1 ? 'review' : 'reviews'})`,
      value: formatNumber(Number(lawyer.ratingAverage), bn),
    });
  }

  const fees: { label: string; value: string }[] = [];
  if (lawyer.openingSessionFee) fees.push({ label: bn ? `প্রথম ${formatNumber(lawyer.openingSessionMinutes, bn)} মিনিট` : `First ${lawyer.openingSessionMinutes} minutes`, value: formatMoney(lawyer.openingSessionFee, bn) });
  if (lawyer.additionalMinuteRate) fees.push({ label: bn ? 'প্রতি অতিরিক্ত মিনিট' : 'Each additional minute', value: formatMoney(lawyer.additionalMinuteRate, bn) });

  return (
    <>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="min-w-0 space-y-5">
          <header className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-7">
              <Avatar key={lawyer.id} name={name} image={lawyer.profileImage} />
              <div className="min-w-0">
                <h1 className="break-words font-serif text-3xl leading-tight text-slate-900 sm:text-4xl">{name}</h1>
                {subtitle && <p className="mt-1.5 text-slate-600">{subtitle}</p>}
                <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600">
                  {lawyer.isOnline && <li className="flex items-center gap-2 font-medium text-emerald-700"><span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />{bn ? 'অনলাইন' : 'Online'}</li>}
                  {lawyer.location && <li className="flex items-center gap-2"><MapPin className="h-4 w-4 shrink-0 text-brand-300" aria-hidden="true" />{lawyer.location}</li>}
                  {lawyer.barCouncilId && <li className="flex items-center gap-2"><Scale className="h-4 w-4 shrink-0 text-brand-300" aria-hidden="true" />{bn ? 'বার কাউন্সিল আইডি' : 'Bar Council ID'}: {lawyer.barCouncilId}</li>}
                  {Boolean(lawyer.languages?.length) && <li className="flex items-center gap-2"><Languages className="h-4 w-4 shrink-0 text-brand-300" aria-hidden="true" />{lawyer.languages!.join(', ')}</li>}
                </ul>
              </div>
            </div>
            {stats.length > 0 && (
              <dl className="mt-6 flex flex-wrap gap-x-10 gap-y-4 border-t border-slate-100 pt-5">
                {stats.map((stat) => (
                  <div key={stat.label} className="flex flex-col-reverse">
                    <dt className="text-sm text-slate-600">{stat.label}</dt>
                    <dd className="text-2xl font-semibold text-brand-600">{stat.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </header>

          {lawyer.bio && (
            <Section title={bn ? 'পরিচিতি' : 'About'}>
              <p className="whitespace-pre-line break-words leading-relaxed text-slate-600">{lawyer.bio}</p>
            </Section>
          )}

          {(lawyer.expertise.length > 0 || lawyer.disciplines.length > 0) && (
            <Section title={bn ? 'যেসব বিষয়ে সহায়তা করেন' : 'Practice areas'}>
              {lawyer.expertise.length > 0 && (
                <ul className="flex flex-wrap gap-2">
                  {lawyer.expertise.map((item) => <li key={item.id} className="rounded-full bg-brand-50 px-4 py-1.5 text-sm font-medium text-brand-600">{item.name}</li>)}
                </ul>
              )}
              {disciplines.length > 0 && (
                <ul id="lawyer-disciplines" className="mt-5 grid gap-x-6 gap-y-2.5 text-sm text-slate-600 sm:grid-cols-2">
                  {disciplines.map((item) => <li key={item.id} className="flex gap-2"><Check className="mt-1 h-4 w-4 shrink-0 text-brand-300" aria-hidden="true" />{item.name}</li>)}
                </ul>
              )}
              {hiddenDisciplines > 0 && (
                <button type="button" onClick={() => setShowAllDisciplines(!showAllDisciplines)} aria-expanded={showAllDisciplines} aria-controls="lawyer-disciplines" className="mt-3 min-h-11 text-sm font-semibold text-brand-500 hover:underline">
                  {showAllDisciplines ? (bn ? 'কম দেখুন' : 'Show less') : (bn ? `আরও ${formatNumber(hiddenDisciplines, bn)}টি দেখুন` : `Show ${hiddenDisciplines} more`)}
                </button>
              )}
            </Section>
          )}

          {lawyer.packages.length > 0 && (
            <Section title={bn ? 'সেবাসমূহ' : 'Services'}>
              <ul className="divide-y divide-slate-100">
                {lawyer.packages.map((item) => (
                  <li key={item.id} className="py-5 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <h3 className="font-semibold text-slate-900">{item.title}</h3>
                      {getPackagePrice(item, bn) && <p className="text-sm font-semibold text-brand-500">{getPackagePrice(item, bn)}</p>}
                    </div>
                    {item.description && <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{item.description}</p>}
                    {Boolean(item.estimatedDeliveryDays) && <p className="mt-1.5 text-sm text-slate-600">{bn ? `আনুমানিক সময়: ${formatNumber(item.estimatedDeliveryDays!, bn)} দিন` : `Estimated time: ${item.estimatedDeliveryDays} ${item.estimatedDeliveryDays === 1 ? 'day' : 'days'}`}</p>}
                    {Boolean(item.serviceDetails?.length) && (
                      <ul className="mt-3 grid gap-x-6 gap-y-2 text-sm text-slate-600 sm:grid-cols-2">
                        {item.serviceDetails!.map((detail, index) => <li key={index} className="flex gap-2"><Check className="mt-1 h-4 w-4 shrink-0 text-brand-300" aria-hidden="true" />{detail.text}</li>)}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {experience.length > 0 && (
            <Section title={bn ? 'অভিজ্ঞতা' : 'Experience'}>
              <ul className="space-y-5">
                {experience.map((item) => (
                  <li key={item.id} className="flex gap-4">
                    <Briefcase className="mt-1 h-5 w-5 shrink-0 text-brand-300" aria-hidden="true" />
                    <div className="min-w-0">
                      <h3 className="font-semibold text-slate-900">{item.title}</h3>
                      {item.courtName && <p className="text-sm text-slate-600">{item.courtName}</p>}
                      <p className="text-sm text-slate-500">{getExperiencePeriod(item, bn)}</p>
                      {item.description && <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-600">{item.description}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {education.length > 0 && (
            <Section title={bn ? 'শিক্ষা' : 'Education'}>
              <ul className="space-y-5">
                {education.map((item) => (
                  <li key={item.id} className="flex gap-4">
                    <GraduationCap className="mt-1 h-5 w-5 shrink-0 text-brand-300" aria-hidden="true" />
                    <div className="min-w-0">
                      <h3 className="font-semibold text-slate-900">{item.degree}</h3>
                      <p className="text-sm text-slate-600">{[item.institution, item.passingYear].filter(Boolean).join(' · ')}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {lawyer.reviews.length > 0 && (
            <Section title={bn ? 'সাম্প্রতিক রিভিউ' : 'Recent reviews'}>
              <ul className="divide-y divide-slate-100">
                {lawyer.reviews.map((review) => (
                  <li key={review.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold text-slate-900">{review.reviewer?.fullName || (bn ? 'সমাধান ব্যবহারকারী' : 'Somadhan client')}</p>
                      <p className="flex items-center gap-1 text-sm font-medium text-slate-700"><Star className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden="true" /><span className="sr-only">{bn ? 'রেটিং' : 'Rating'}</span>{formatNumber(review.rating, bn)}</p>
                    </div>
                    {review.comment && <p className="mt-1.5 break-words text-sm leading-relaxed text-slate-600">{review.comment}</p>}
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
            <h2 className="text-sm font-medium text-slate-600">{bn ? 'পরামর্শ ফি শুরু' : 'Consultation from'}</h2>
            <p className="mt-1 text-3xl font-semibold text-slate-900">{lawyer.consultationStartingPrice ? formatMoney(lawyer.consultationStartingPrice, bn) : (bn ? 'অ্যাপে দেখুন' : 'See in app')}</p>
            {fees.length > 0 && (
              <dl className="mt-5 space-y-2.5 border-t border-slate-100 pt-5 text-sm">
                {fees.map((fee) => (
                  <div key={fee.label} className="flex justify-between gap-4">
                    <dt className="text-slate-600">{fee.label}</dt>
                    <dd className="font-semibold text-slate-900">{fee.value}</dd>
                  </div>
                ))}
              </dl>
            )}
            <div className="mt-6 hidden lg:block"><ContactButton lawyer={lawyer} bn={bn} location="lawyer_profile_sidebar" /></div>
            <p className="mt-4 text-sm leading-relaxed text-slate-600">{bn ? 'কল ও বুকিং সমাধান অ্যাপে হয়।' : 'Calls and bookings take place in the Somadhan app.'}</p>
          </section>

          {(lawyer.chamberAddress || lawyer.courts.length > 0) && (
            <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 text-sm sm:p-7">
              {lawyer.chamberAddress && <div><h2 className="font-semibold text-slate-900">{bn ? 'চেম্বারের ঠিকানা' : 'Chamber address'}</h2><p className="mt-1 break-words leading-relaxed text-slate-600">{lawyer.chamberAddress}</p></div>}
              {lawyer.courts.length > 0 && <div><h2 className="font-semibold text-slate-900">{bn ? 'আদালত' : 'Courts'}</h2><p className="mt-1 leading-relaxed text-slate-600">{lawyer.courts.map((court) => court.name).join(', ')}</p></div>}
            </section>
          )}
        </aside>
      </div>

      {/* Sticky, not fixed, so it stops above the footer. */}
      <div className="sticky bottom-0 z-30 -mx-4 mt-5 border-t border-slate-200 bg-white/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:-mx-6 sm:px-6 lg:hidden">
        <ContactButton lawyer={lawyer} bn={bn} location="lawyer_profile_mobile_bar" />
      </div>
    </>
  );
};

const LawyerProfilePage: React.FC = () => {
  const { id = '' } = useParams();
  const { language } = useLanguage();
  const bn = language === 'bn';
  const { state, retry } = useLawyerProfile(id);
  const lawyer = state.status === 'ready' ? state.lawyer : null;
  const name = lawyer?.fullName || (bn ? 'আইনজীবীর প্রোফাইল' : 'Lawyer Profile');

  useEffect(() => {
    initializeAnalytics();
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  useDocumentMeta({
    title: `${name} | ${bn ? 'সমাধান' : 'Somadhan'}`,
    description: bn ? `সমাধানে ${name}: অভিজ্ঞতা, সেবা ও পরামর্শ ফি দেখুন।` : `${name} on Somadhan: see experience, services, and consultation fees.`,
    canonical: `https://somadhan.com/lawyer-profile/${encodeURIComponent(id)}`,
  });

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-base text-slate-900 antialiased selection:bg-brand-100 selection:text-brand-900">
      <Navbar solid />
      <main className="mx-auto min-h-[80vh] max-w-6xl px-4 pt-24 sm:px-6 lg:pb-16">
        {state.status === 'ready' && <LawyerDetails key={state.lawyer.id} lawyer={state.lawyer} bn={bn} />}

        {state.status === 'loading' && (
          <div role="status">
            <span className="sr-only">{bn ? 'প্রোফাইল লোড হচ্ছে' : 'Loading profile'}</span>
            <div aria-hidden="true" className="grid animate-pulse gap-5 motion-reduce:animate-none lg:grid-cols-[minmax(0,1fr)_340px]">
              <div className="h-64 rounded-2xl bg-slate-200/70" />
              <div className="h-64 rounded-2xl bg-slate-200/70" />
            </div>
          </div>
        )}

        {state.status === 'notFound' && (
          <div className="py-20 text-center">
            <h1 className="text-2xl font-semibold">{bn ? 'প্রোফাইলটি পাওয়া যায়নি' : 'Lawyer profile not found'}</h1>
            <p className="mt-2 text-slate-600">{bn ? 'লিংকটি ভুল হতে পারে, অথবা প্রোফাইলটি এখন আর নেই।' : 'The link may be wrong, or this profile is no longer available.'}</p>
            <Link to="/" className="mt-6 inline-flex min-h-12 items-center rounded-full bg-brand-600 px-6 text-sm font-semibold text-white hover:bg-brand-700">{bn ? 'হোমে ফিরুন' : 'Back to home'}</Link>
          </div>
        )}

        {state.status === 'error' && (
          <div role="alert" className="py-20 text-center">
            <h1 className="text-2xl font-semibold">{bn ? 'প্রোফাইল লোড করা যায়নি' : 'Unable to load this profile'}</h1>
            <p className="mt-2 text-slate-600">{bn ? 'ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।' : 'Check your connection and try again.'}</p>
            <button type="button" onClick={retry} className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-brand-600 px-6 text-sm font-semibold text-white hover:bg-brand-700"><RefreshCw className="h-4 w-4" aria-hidden="true" />{bn ? 'আবার চেষ্টা করুন' : 'Try again'}</button>
          </div>
        )}
      </main>
      <SpeedInsights />
    </div>
  );
};

export default LawyerProfilePage;
