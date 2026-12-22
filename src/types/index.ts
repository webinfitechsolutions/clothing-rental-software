export type GarmentCategory =
  | 'Bridal Wear'
  | 'Groom Wear'
  | 'Lehengas'
  | 'Sarees'
  | 'Sherwanis'
  | 'Indo Western'
  | 'Party Wear'
  | 'Gowns'
  | 'Kids Wear'
  | 'Accessories';

export const GARMENT_CATEGORIES: GarmentCategory[] = [
  'Bridal Wear',
  'Groom Wear',
  'Lehengas',
  'Sarees',
  'Sherwanis',
  'Indo Western',
  'Party Wear',
  'Gowns',
  'Kids Wear',
  'Accessories',
];

export type AvailabilityStatus =
  | 'Available'
  | 'Booked'
  | 'Rented'
  | 'Under Cleaning'
  | 'Under Repair'
  | 'Quality Check'
  | 'Archived';

export type GarmentCondition = 'Mint' | 'Excellent' | 'Good' | 'Fair' | 'Needs Repair';

export type BookingStatus =
  | 'Enquiry'
  | 'Confirmed'
  | 'Advance Paid'
  | 'Ready for Pickup'
  | 'Issued'
  | 'Returned'
  | 'Cancelled'
  | 'Overdue';

export const BOOKING_STATUSES: BookingStatus[] = [
  'Enquiry',
  'Confirmed',
  'Advance Paid',
  'Ready for Pickup',
  'Issued',
  'Returned',
  'Cancelled',
  'Overdue',
];

export type CleaningStatus =
  | 'Waiting for Cleaning'
  | 'Cleaning in Progress'
  | 'Cleaning Completed'
  | 'Under Repair'
  | 'Quality Check'
  | 'Available';

export const CLEANING_STATUSES: CleaningStatus[] = [
  'Waiting for Cleaning',
  'Cleaning in Progress',
  'Cleaning Completed',
  'Under Repair',
  'Quality Check',
  'Available',
];

export type UserRole = 'Owner' | 'Manager' | 'Stylist' | 'Quality Staff';

export interface QRTokenHistoryEntry {
  token: string;
  createdAt: string;
  disabledAt?: string;
  reason?: string;
}

export interface Garment {
  id: string; // e.g., GJ5-BRL-001
  name: string;
  category: GarmentCategory;
  subcategory: string;
  brand: string;
  size: string;
  color: string;
  description: string;
  photos: string[];
  rentalPrice: number;
  securityDeposit: number;
  purchasePrice: number; // Admin only
  condition: GarmentCondition;
  status: AvailabilityStatus;
  qrToken: string;
  qrEnabled: boolean;
  qrGeneratedAt: string;
  qrPrintCount: number;
  qrDisabledHistory: QRTokenHistoryEntry[];
  createdAt: string;
  totalRentals: number;
  notes?: string;
  rackLocation?: string;
}

export interface Customer {
  id: string;
  name: string;
  mobile: string;
  email: string;
  address: string;
  city: string;
  idProofType?: 'Aadhaar' | 'PAN' | 'Driving License' | 'Passport';
  idProofLast4?: string;
  notes: string;
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  bookingId: string;
  customerId: string;
  amount: number;
  type: 'Advance' | 'Balance' | 'Security Deposit' | 'Late Fee' | 'Damage Charge' | 'Refund';
  method: 'Cash' | 'UPI' | 'Card' | 'Bank Transfer';
  date: string;
  note?: string;
}

export interface Booking {
  id: string; // e.g., BK-2026-101
  customerId: string;
  garmentId: string;
  eventDate: string;
  pickupDate: string;
  expectedReturnDate: string;
  actualReturnDate?: string;
  rentalAmount: number;
  securityDeposit: number;
  advancePaid: number;
  balancePaid: number;
  lateFee: number;
  damageCharge: number;
  discount: number;
  status: BookingStatus;
  notes: string;
  createdAt: string;
  createdBy: string;
  // Issue / Handover tracking
  issueCondition?: GarmentCondition;
  issuePhotos?: string[];
  issueNotes?: string;
  issuedAt?: string;
  issuedBy?: string;
  // Return tracking
  returnCondition?: GarmentCondition;
  returnPhotos?: string[];
  returnNotes?: string;
  missingAccessories?: string;
  returnedAt?: string;
  returnedBy?: string;
}

export interface CleaningRecord {
  id: string;
  garmentId: string;
  bookingId?: string;
  cleaningDate: string;
  status: CleaningStatus;
  cost: number;
  staffMember: string;
  vendorOrType: 'In-House Dry Clean' | 'Premium Dry Cleaner' | 'Embroidery Repair' | 'Steam & Press' | 'Alteration & Tailoring';
  notes: string;
  completionDate?: string;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  type: 'booking' | 'issue' | 'return' | 'cleaning' | 'qr' | 'inventory' | 'payment' | 'customer';
  title: string;
  description: string;
  garmentId?: string;
  bookingId?: string;
  actor: string;
}

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  mobile: string;
  role: UserRole;
  active: boolean;
  lastActive: string;
}

export interface AppSettings {
  businessName: string;
  tagline: string;
  address: string;
  city: string;
  phone: string;
  whatsapp: string;
  email: string;
  gstNumber: string;
  defaultDepositPercent: number;
  defaultDepositMin: number;
  lateFeePerDay: number;
  rentalDurationDays: number;
  cleaningBufferDays: number;
  cancellationPolicy: string;
  rentalTerms: string;
  receiptFooter: string;
  showPurchasePriceAdminOnly: boolean;
  currentRole: UserRole;
  currentUserName: string;
  currencySymbol: string;
}

export type NavRoute =
  | 'dashboard'
  | 'inventory'
  | 'garment-detail'
  | 'scanner'
  | 'bookings'
  | 'customers'
  | 'returns'
  | 'cleaning'
  | 'qr-tags'
  | 'reports'
  | 'settings';
