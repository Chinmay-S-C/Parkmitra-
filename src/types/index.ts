export type UserRole = 'driver' | 'owner';

export type SupportedLanguage = 'en' | 'hi' | 'mr';

export type AuthProviderType = 'email' | 'phone' | 'google';

export type VehicleCategory = 'hatchback' | 'sedan' | 'suv' | 'ev' | 'two-wheeler';

export interface Vehicle {
  id: string;
  name: string;
  brand: string;
  category: VehicleCategory;
  plateNumber: string;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
  turningRadiusM: number;
  fuelType: 'Petrol' | 'Diesel' | 'EV' | 'CNG';
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone: string;
  photoUrl?: string;
  authProvider: AuthProviderType;
  activeRole: UserRole | null;
  preferredLanguage: SupportedLanguage;
  vehicles: Vehicle[];
  defaultVehicleId: string;
  kycVerified: boolean;
  createdAt: string;
}

export type SpaceType = 'driveway' | 'covered-stilt' | 'courtyard' | 'basement' | 'open-lot';

export type ParkTrustStatus = 'unverified' | 'pending' | 'verified';

export interface ParkingDimensions {
  lengthCm: number;
  widthCm: number;
  heightCm: number; // 0 or >= 400 means open sky / no overhead limit
}

export interface ParkingPricing {
  fixedHourlyRate: number;
  fixedHalfDayRate: number; // 6-hour pass
  actualBaseFee: number;
  actualPerMinuteRate: number;
  minimumMinutes: number;
}

export interface ParkingAvailability {
  isOpen: boolean;
  openTime: string; // e.g. '06:00'
  closeTime: string; // e.g. '23:00'
  days: string[];
  slotsTotal: number;
}

export interface ParkTrustVerification {
  status: ParkTrustStatus;
  score: number; // 0-100
  documentsSubmitted: string[];
  verifiedAt?: string;
  badges: string[];
}

export interface ParkingListing {
  id: string;
  ownerId: string;
  ownerName: string;
  ownerPhone: string;
  title: string;
  locality: string;
  address: string;
  lat: number;
  lng: number;
  photos: string[];
  description: string;
  spaceType: SpaceType;
  dimensions: ParkingDimensions;
  entranceWidthCm: number;
  roadWidthMeters: number;
  laneTurns: number;
  surfaceType: 'Concrete' | 'Paved Tiles' | 'Asphalt' | 'Gravel';
  covered: boolean;
  evCharging: boolean;
  cctv: boolean;
  securityGuard: boolean;
  availability: ParkingAvailability;
  pricing: ParkingPricing;
  parkTrust: ParkTrustVerification;
  rating: number;
  reviewCount: number;
  createdAt: string;
}

export type BookingMode = 'fixed' | 'actual';

export type BookingStatus =
  | 'pending'
  | 'approved'
  | 'checked-in'
  | 'completed'
  | 'rejected'
  | 'cancelled';

export interface Booking {
  id: string;
  listingId: string;
  listingTitle: string;
  listingLocality: string;
  listingAddress: string;
  ownerId: string;
  ownerName: string;
  driverId: string;
  driverName: string;
  driverPhone: string;
  vehicleId: string;
  vehicleName: string;
  vehiclePlate: string;
  mode: BookingMode;
  status: BookingStatus;
  scheduledStart: string;
  scheduledEnd: string;
  plannedHours: number;
  checkInAt?: string;
  checkOutAt?: string;
  otpCode: string;
  qrToken: string;
  estimatedAmount: number;
  finalAmount: number;
  platformFee: number;
  ownerPayout: number;
  paymentStatus: 'authorized' | 'paid' | 'settled' | 'refunded';
  isRescue?: boolean;
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  bookingId: string;
  listingId: string;
  listingTitle: string;
  driverId: string;
  driverName: string;
  ownerId: string;
  ownerName: string;
  amount: number;
  platformFee: number;
  ownerNetAmount: number;
  mode: BookingMode;
  method: 'UPI' | 'Card' | 'ParkMitra Wallet';
  status: 'completed' | 'settled';
  timestamp: string;
  description: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  targetRole: UserRole | 'both';
  title: string;
  message: string;
  type: 'booking' | 'checkin' | 'checkout' | 'payment' | 'trust' | 'rescue';
  read: boolean;
  createdAt: string;
  relatedBookingId?: string;
}

export interface ParkFitResult {
  score: number;
  verdict: 'Perfect Fit' | 'Tight Fit' | 'Not Recommended';
  fits: boolean;
  lengthClearanceCm: number;
  widthClearanceCm: number;
  heightClearanceCm: number | null;
  entranceClearanceCm: number;
  warnings: string[];
  recommendation: string;
}

export interface LaneIQResult {
  score: number;
  difficulty: 'Easy' | 'Moderate' | 'Narrow / Expert';
  roadWidthMeters: number;
  estimatedManeuverMinutes: number;
  guidance: string[];
}

export interface ParkPulseLocalityMetric {
  locality: string;
  demandScore: number; // 0-100
  activeListings: number;
  totalBookings: number;
  avgHourlyRate: number;
  suggestedHourlyRate: number;
  peakHours: string;
  utilizationPct: number;
}
