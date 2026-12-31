export const LAWYER_API = 'https://api.somadhan.com/v1/lawyers';

interface NamedItem {
  id: string;
  name: string;
}

export interface LawyerExperience {
  id: string;
  title: string | null;
  courtName: string | null;
  description: string | null;
  startDate: string | null;
  endDate: string | null;
  isCurrent: boolean;
}

export interface LawyerEducation {
  id: string;
  degree: string | null;
  institution: string | null;
  passingYear: string | null;
}

export interface LawyerPackage {
  id: string;
  title: string;
  description: string | null;
  price: string | number | null;
  pricingType: string | null;
  estimatedDeliveryDays: number | null;
  serviceDetails: { text: string }[] | null;
}

export interface LawyerReview {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  reviewer: { fullName: string | null } | null;
}

// Only the fields the page shows. The API also returns the lawyer's phone and email;
// they are left out on purpose, because clients contact lawyers through the app.
export interface LawyerProfile {
  id: string;
  lawyerCode: string | null;
  fullName: string | null;
  profileImage: string | null;
  jobTitle: string | null;
  organization: string | null;
  openingSessionMinutes: number;
  openingSessionFee: string | null;
  additionalMinuteRate: string | null;
  consultationStartingPrice: string | null;
  yearsOfExperience: number | null;
  totalSessions: number | null;
  totalReviews: number | null;
  ratingAverage: number | string | null;
  isOnline: boolean;
  barCouncilId: string | null;
  bio: string | null;
  chamberAddress: string | null;
  location: string | null;
  languages: string[] | null;
  expertise: NamedItem[];
  disciplines: NamedItem[];
  courts: NamedItem[];
  experience: LawyerExperience[];
  education: LawyerEducation[];
  packages: LawyerPackage[];
  reviews: LawyerReview[];
  availability: { isInstantCallAvailable: boolean; isAnotherCall: boolean } | null;
}

/** Returns null when the lawyer does not exist or the id is not valid. */
export async function readLawyerProfile(id: string, signal?: AbortSignal): Promise<LawyerProfile | null> {
  const response = await fetch(`${LAWYER_API}/${encodeURIComponent(id)}`, {
    headers: { Accept: 'application/json' },
    credentials: 'omit',
    signal,
  });
  if (response.status === 404 || response.status === 400) return null;
  if (!response.ok) throw new Error(`Lawyer profile request failed (${response.status})`);
  return response.json();
}
