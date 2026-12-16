export type UserRole = "PLAYER" | "VENUE_OWNER" | "CASHIER";

export type SportType = "Bulu Tangkis" | "Futsal" | "Padel" | "Mini Soccer";

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  venueId?: string;
}

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  venueId?: string;
}

export interface Court {
  id: string;
  venueId: string;
  name: string;
  surface: string;
  isIndoor: boolean;
  offPeakPrice: number;
  peakPrice: number;
}

export interface Venue {
  id: string;
  name: string;
  sport: SportType;
  district: string;
  city: string;
  address: string;
  openHour: number; // e.g., 8 (08:00)
  closeHour: number; // e.g., 22 (22:00)
  peakStartHour: number; // e.g., 17 (17:00)
  rating: number;
  facilities: string[];
  courts: Court[];
}

export type BookingChannel = "ONLINE" | "WALK_IN_POS";
export type BookingStatus = "CONFIRMED" | "PENDING_PAYMENT" | "CANCELLED";
export type PaymentMethod = "QRIS" | "VIRTUAL_ACCOUNT" | "E_WALLET" | "CASH";

export interface Booking {
  id: string;
  bookingCode: string;
  venueId: string;
  courtId: string;
  courtName: string;
  venueName: string;
  sport: SportType;
  userId?: string;
  customerName: string;
  date: string; // YYYY-MM-DD
  timeSlot: string; // e.g. "19:00"
  channel: BookingChannel;
  paymentMethod: PaymentMethod;
  status: BookingStatus;
  basePrice: number;
  discountAmount: number;
  finalPrice: number;
  commissionAmount: number; // 5% for ONLINE, 0 for WALK_IN_POS
  netSettlement: number;
  splitCount: number;
  createdAt: string;
}

export interface SlotLock {
  key: string; // `${courtId}:${date}:${timeSlot}`
  venueId: string;
  courtId: string;
  date: string;
  timeSlot: string;
  userId: string;
  expiresAt: number; // epoch ms
}

export type EventHostType = "VENUE_HOSTED" | "PLATFORM_HOSTED";

export interface SportEvent {
  id: string;
  title: string;
  sport: SportType;
  hostType: EventHostType;
  organizerName: string;
  venueId: string;
  venueName: string;
  date: string;
  timeRange: string;
  entryFee: number;
  maxParticipants: number;
  registeredCount: number;
  prizePool: string;
  description: string;
}

export interface EventRegistration {
  id: string;
  eventId: string;
  userId: string;
  participantName: string;
  ticketCode: string;
  paidAmount: number;
  createdAt: string;
}

export interface PromoRule {
  id: string;
  venueId: string;
  label: string;
  discountPercent: number;
  startHour: number;
  endHour: number;
  active: boolean;
}

export interface CourtixDatabase {
  users: User[];
  venues: Venue[];
  bookings: Booking[];
  locks: SlotLock[];
  events: SportEvent[];
  eventRegistrations: EventRegistration[];
  promos: PromoRule[];
}
