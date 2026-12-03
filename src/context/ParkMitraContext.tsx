import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  SEED_BOOKINGS,
  SEED_LISTINGS,
  SEED_NOTIFICATIONS,
  SEED_PAYMENTS,
  SEED_USERS,
  VEHICLE_PRESETS,
} from '../data/puneSeedData';
import {
  registerWithEmailFirebase,
  signInWithEmailFirebase,
  signInWithGoogleFirebase,
  signOutFirebase,
  syncBookingToFirestore,
  syncListingToFirestore,
  syncPaymentToFirestore,
  syncProfileToFirestore,
} from '../services/firebase';
import {
  calculateActualTimeBill,
  calculateFixedTimePrice,
  canAccessOwnerManagement,
  canUserBookListing,
  generateSessionCodes,
} from '../services/parkLogic';
import type {
  AppNotification,
  AuthProviderType,
  Booking,
  BookingMode,
  ParkingListing,
  PaymentRecord,
  SupportedLanguage,
  UserProfile,
  UserRole,
  Vehicle,
} from '../types';

const STORAGE_KEY = 'parkmitra_unified_db_v1';

interface UnifiedDatabaseState {
  users: UserProfile[];
  currentUserId: string | null;
  listings: ParkingListing[];
  bookings: Booking[];
  payments: PaymentRecord[];
  notifications: AppNotification[];
}

function loadInitialDb(): UnifiedDatabaseState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as UnifiedDatabaseState;
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.listings)) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupted local storage and reseed
  }
  return {
    users: SEED_USERS,
    currentUserId: null,
    listings: SEED_LISTINGS,
    bookings: SEED_BOOKINGS,
    payments: SEED_PAYMENTS,
    notifications: SEED_NOTIFICATIONS,
  };
}

interface RegisterPayload {
  name: string;
  email?: string;
  phone?: string;
  password?: string;
  provider: AuthProviderType;
}

interface CreateBookingPayload {
  listingId: string;
  vehicleId: string;
  mode: BookingMode;
  plannedHours: number;
  scheduledStart: string;
  isRescue?: boolean;
}

interface ActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  data?: T;
}

interface ParkMitraContextValue {
  currentUser: UserProfile | null;
  users: UserProfile[];
  listings: ParkingListing[];
  bookings: Booking[];
  payments: PaymentRecord[];
  notifications: AppNotification[];
  unreadNotificationCount: number;
  defaultVehicle: Vehicle | undefined;

  // Auth & Unified Identity
  loginWithEmail: (email: string, password: string) => Promise<ActionResult<UserProfile>>;
  loginWithPhoneOtp: (phone: string, otp: string, name?: string) => Promise<ActionResult<UserProfile>>;
  loginWithGoogle: () => Promise<ActionResult<UserProfile>>;
  loginDemoUser: (uid: string) => void;
  registerAccount: (payload: RegisterPayload) => Promise<ActionResult<UserProfile>>;
  logout: () => Promise<void>;

  // Role Selection & Switching (saved in profile)
  setRole: (role: UserRole) => void;
  switchRole: (role: UserRole) => void;
  setLanguage: (lang: SupportedLanguage) => void;
  updateProfileInfo: (patch: Partial<Pick<UserProfile, 'name' | 'phone' | 'email'>>) => void;

  // Vehicles
  addVehicle: (vehicle: Omit<Vehicle, 'id'>) => void;
  removeVehicle: (vehicleId: string) => void;
  setDefaultVehicle: (vehicleId: string) => void;

  // Shared Bookings (Driver & Owner unified)
  createBooking: (payload: CreateBookingPayload) => ActionResult<Booking>;
  approveBooking: (bookingId: string) => ActionResult;
  rejectBooking: (bookingId: string) => ActionResult;
  cancelBooking: (bookingId: string) => ActionResult;
  checkInBooking: (bookingId: string, otpInput?: string) => ActionResult<Booking>;
  checkOutBooking: (
    bookingId: string,
    paymentMethod?: PaymentRecord['method']
  ) => ActionResult<Booking>;

  // Owner Listings & Verification
  addListing: (
    listing: Omit<ParkingListing, 'id' | 'ownerId' | 'ownerName' | 'ownerPhone' | 'rating' | 'reviewCount' | 'createdAt'>
  ) => ActionResult<ParkingListing>;
  updateListing: (listingId: string, patch: Partial<ParkingListing>) => ActionResult;
  deleteListing: (listingId: string) => ActionResult;
  submitParkTrustVerification: (listingId: string, docs: string[]) => ActionResult;

  // Notifications & Demo Reset
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  resetDemoData: () => void;
}

const ParkMitraContext = createContext<ParkMitraContextValue | undefined>(undefined);

export function ParkMitraProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<UnifiedDatabaseState>(loadInitialDb);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // ignore storage quota edge cases
    }
  }, [db]);

  const currentUser = useMemo(
    () => db.users.find((u) => u.uid === db.currentUserId) ?? null,
    [db.users, db.currentUserId]
  );

  const defaultVehicle = useMemo(() => {
    if (!currentUser) return undefined;
    return (
      currentUser.vehicles.find((v) => v.id === currentUser.defaultVehicleId) ??
      currentUser.vehicles[0]
    );
  }, [currentUser]);

  const userNotifications = useMemo(() => {
    if (!currentUser) return [];
    return db.notifications
      .filter((n) => n.userId === currentUser.uid)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [db.notifications, currentUser]);

  const activeRole = currentUser?.activeRole;
  const unreadNotificationCount = useMemo(
    () =>
      userNotifications.filter(
        (n) => !n.read && (n.targetRole === 'both' || !activeRole || n.targetRole === activeRole)
      ).length,
    [userNotifications, activeRole]
  );

  const createDefaultVehicle = (seedName = 'Tata Nexon EV'): Vehicle => {
    const preset = VEHICLE_PRESETS.find((v) => v.name === seedName) ?? VEHICLE_PRESETS[0];
    return {
      ...preset,
      id: `veh-${Date.now()}`,
      plateNumber: 'MH 12 PM 2026',
    };
  };

  const loginWithEmail = async (
    email: string,
    password: string
  ): Promise<ActionResult<UserProfile>> => {
    const normalized = email.trim().toLowerCase();
    if (!normalized || !password.trim()) {
      return { ok: false, error: 'Please enter both email and password.' };
    }
    try {
      await signInWithEmailFirebase(normalized, password);
    } catch {
      // Allow local prototype accounts even if Firebase isn't configured
    }
    const existing = db.users.find((u) => u.email.toLowerCase() === normalized);
    if (!existing) {
      return {
        ok: false,
        error: 'No account found with that email. Use Create Account or try a demo profile.',
      };
    }
    setDb((prev) => ({ ...prev, currentUserId: existing.uid }));
    return { ok: true, data: existing };
  };

  const loginWithPhoneOtp = async (
    phone: string,
    otp: string,
    name?: string
  ): Promise<ActionResult<UserProfile>> => {
    const cleanPhone = phone.replace(/\s+/g, '');
    if (cleanPhone.length < 10) {
      return { ok: false, error: 'Please enter a valid 10-digit Indian mobile number.' };
    }
    if (otp.trim() !== '1234' && otp.trim().length !== 4) {
      return { ok: false, error: 'Enter the 4-digit OTP (use 1234 for instant verification).' };
    }

    const existing = db.users.find(
      (u) => u.phone.replace(/\s+/g, '').endsWith(cleanPhone.slice(-10))
    );
    if (existing) {
      setDb((prev) => ({ ...prev, currentUserId: existing.uid }));
      return { ok: true, data: existing };
    }

    const veh = createDefaultVehicle();
    const newUser: UserProfile = {
      uid: `user-${Date.now()}`,
      name: name?.trim() || 'Pune Commuter',
      email: `user.${cleanPhone.slice(-4)}@parkmitra.in`,
      phone: phone.startsWith('+91') ? phone : `+91 ${cleanPhone.slice(-10)}`,
      authProvider: 'phone',
      activeRole: null,
      preferredLanguage: 'en',
      kycVerified: false,
      defaultVehicleId: veh.id,
      vehicles: [veh],
      createdAt: new Date().toISOString(),
    };
    setDb((prev) => ({
      ...prev,
      users: [...prev.users, newUser],
      currentUserId: newUser.uid,
    }));
    void syncProfileToFirestore(newUser);
    return { ok: true, data: newUser };
  };

  const loginWithGoogle = async (): Promise<ActionResult<UserProfile>> => {
    let googleName = 'Priya Gokhale';
    let googleEmail = 'priya.gokhale@gmail.com';
    try {
      const fbUser = await signInWithGoogleFirebase();
      if (fbUser?.email) {
        googleEmail = fbUser.email;
        googleName = fbUser.displayName || googleName;
      }
    } catch {
      // Fallback to demo Google Sign-In when Firebase popup isn't configured
    }

    const existing = db.users.find((u) => u.email.toLowerCase() === googleEmail.toLowerCase());
    if (existing) {
      setDb((prev) => ({ ...prev, currentUserId: existing.uid }));
      return { ok: true, data: existing };
    }

    const veh = createDefaultVehicle('Maruti Suzuki Swift');
    const newUser: UserProfile = {
      uid: `user-g-${Date.now()}`,
      name: googleName,
      email: googleEmail,
      phone: '+91 98220 55410',
      authProvider: 'google',
      activeRole: null,
      preferredLanguage: 'en',
      kycVerified: true,
      defaultVehicleId: veh.id,
      vehicles: [veh],
      createdAt: new Date().toISOString(),
    };
    setDb((prev) => ({
      ...prev,
      users: [...prev.users, newUser],
      currentUserId: newUser.uid,
    }));
    void syncProfileToFirestore(newUser);
    return { ok: true, data: newUser };
  };

  const loginDemoUser = (uid: string) => {
    const found = db.users.find((u) => u.uid === uid);
    if (found) {
      setDb((prev) => ({ ...prev, currentUserId: found.uid }));
    }
  };

  const registerAccount = async (
    payload: RegisterPayload
  ): Promise<ActionResult<UserProfile>> => {
    const name = payload.name.trim();
    const email = (payload.email || '').trim().toLowerCase();
    const phone = (payload.phone || '').trim();

    if (!name) return { ok: false, error: 'Full name is required.' };
    if (!email && !phone) {
      return { ok: false, error: 'Please provide an email address or phone number.' };
    }
    if (email && db.users.some((u) => u.email.toLowerCase() === email)) {
      return { ok: false, error: 'An account with this email already exists. Please sign in.' };
    }

    if (email && payload.password) {
      try {
        await registerWithEmailFirebase(email, payload.password);
      } catch {
        // local mode fallback
      }
    }

    const veh = createDefaultVehicle();
    const newUser: UserProfile = {
      uid: `user-${Date.now()}`,
      name,
      email: email || `${name.toLowerCase().replace(/\s+/g, '.')}@parkmitra.in`,
      phone: phone || '+91 98000 11223',
      authProvider: payload.provider,
      activeRole: null,
      preferredLanguage: 'en',
      kycVerified: false,
      defaultVehicleId: veh.id,
      vehicles: [veh],
      createdAt: new Date().toISOString(),
    };

    setDb((prev) => ({
      ...prev,
      users: [...prev.users, newUser],
      currentUserId: newUser.uid,
    }));
    void syncProfileToFirestore(newUser);
    return { ok: true, data: newUser };
  };

  const logout = async () => {
    try {
      await signOutFirebase();
    } catch {
      // ignore
    }
    setDb((prev) => ({ ...prev, currentUserId: null }));
  };

  const updateCurrentUser = (updater: (u: UserProfile) => UserProfile) => {
    if (!currentUser) return;
    setDb((prev) => {
      const updatedUsers = prev.users.map((u) => {
        if (u.uid !== currentUser.uid) return u;
        const next = updater(u);
        void syncProfileToFirestore(next);
        return next;
      });
      return { ...prev, users: updatedUsers };
    });
  };

  const setRole = (role: UserRole) => {
    updateCurrentUser((u) => ({ ...u, activeRole: role }));
  };

  const switchRole = (role: UserRole) => {
    updateCurrentUser((u) => ({ ...u, activeRole: role }));
  };

  const setLanguage = (lang: SupportedLanguage) => {
    updateCurrentUser((u) => ({ ...u, preferredLanguage: lang }));
  };

  const updateProfileInfo = (
    patch: Partial<Pick<UserProfile, 'name' | 'phone' | 'email'>>
  ) => {
    updateCurrentUser((u) => ({ ...u, ...patch }));
  };

  const addVehicle = (vehicle: Omit<Vehicle, 'id'>) => {
    const newVeh: Vehicle = { ...vehicle, id: `veh-${Date.now()}` };
    updateCurrentUser((u) => ({
      ...u,
      vehicles: [...u.vehicles, newVeh],
      defaultVehicleId: u.defaultVehicleId || newVeh.id,
    }));
  };

  const removeVehicle = (vehicleId: string) => {
    updateCurrentUser((u) => {
      const remaining = u.vehicles.filter((v) => v.id !== vehicleId);
      return {
        ...u,
        vehicles: remaining,
        defaultVehicleId:
          u.defaultVehicleId === vehicleId ? (remaining[0]?.id ?? '') : u.defaultVehicleId,
      };
    });
  };

  const setDefaultVehicle = (vehicleId: string) => {
    updateCurrentUser((u) => ({ ...u, defaultVehicleId: vehicleId }));
  };

  const createBooking = (payload: CreateBookingPayload): ActionResult<Booking> => {
    if (!currentUser) {
      return { ok: false, error: 'You must be logged in to book a parking spot.' };
    }
    const listing = db.listings.find((l) => l.id === payload.listingId);
    if (!listing) {
      return { ok: false, error: 'Parking listing not found.' };
    }

    const permission = canUserBookListing(currentUser.uid, listing);
    if (!permission.allowed) {
      return { ok: false, error: permission.reason };
    }

    const vehicle =
      currentUser.vehicles.find((v) => v.id === payload.vehicleId) ?? defaultVehicle;
    if (!vehicle) {
      return { ok: false, error: 'Please add a vehicle in your Vehicle Profile before booking.' };
    }

    const startDate = new Date(payload.scheduledStart);
    const endDate = new Date(startDate.getTime() + payload.plannedHours * 3600 * 1000);
    const { otpCode, qrToken } = generateSessionCodes(listing.id);

    const fixedQuote = calculateFixedTimePrice(payload.plannedHours, listing.pricing);
    const estimatedActual = Math.round(
      listing.pricing.actualBaseFee +
        payload.plannedHours * 60 * listing.pricing.actualPerMinuteRate
    );
    const estimatedAmount = payload.mode === 'fixed' ? fixedQuote.gross : estimatedActual;
    const platformFee =
      payload.mode === 'fixed'
        ? fixedQuote.platformFee
        : Math.round(estimatedAmount * 0.1);
    const ownerPayout = estimatedAmount - platformFee;

    // ParkRescue requests are auto-approved for immediate relief; standard bookings start as 'pending' for Owner approval (or auto-ready if ParkRescue)
    const status = payload.isRescue ? 'approved' : 'pending';

    const booking: Booking = {
      id: `bk-${Date.now().toString().slice(-5)}`,
      listingId: listing.id,
      listingTitle: listing.title,
      listingLocality: listing.locality,
      listingAddress: listing.address,
      ownerId: listing.ownerId,
      ownerName: listing.ownerName,
      driverId: currentUser.uid,
      driverName: currentUser.name,
      driverPhone: currentUser.phone,
      vehicleId: vehicle.id,
      vehicleName: vehicle.name,
      vehiclePlate: vehicle.plateNumber,
      mode: payload.mode,
      status,
      scheduledStart: startDate.toISOString(),
      scheduledEnd: endDate.toISOString(),
      plannedHours: payload.plannedHours,
      otpCode,
      qrToken,
      estimatedAmount,
      finalAmount: estimatedAmount,
      platformFee,
      ownerPayout,
      paymentStatus: 'authorized',
      isRescue: payload.isRescue,
      createdAt: new Date().toISOString(),
    };

    const ownerNotif: AppNotification = {
      id: `notif-${Date.now()}-o`,
      userId: listing.ownerId,
      targetRole: 'owner',
      title: payload.isRescue ? 'ParkRescue Priority Booking' : 'New Booking Request',
      message: `${currentUser.name} (${vehicle.name} • ${vehicle.plateNumber}) booked ${listing.title} (${payload.mode === 'actual' ? 'Actual-Time' : `${payload.plannedHours}h Fixed`}).`,
      type: payload.isRescue ? 'rescue' : 'booking',
      read: false,
      createdAt: new Date().toISOString(),
      relatedBookingId: booking.id,
    };

    const driverNotif: AppNotification = {
      id: `notif-${Date.now()}-d`,
      userId: currentUser.uid,
      targetRole: 'driver',
      title: payload.isRescue ? 'ParkRescue Hold Confirmed' : 'Booking Request Sent',
      message: `${listing.title} • OTP: ${otpCode}. Present QR/OTP at arrival.`,
      type: payload.isRescue ? 'rescue' : 'booking',
      read: false,
      createdAt: new Date().toISOString(),
      relatedBookingId: booking.id,
    };

    setDb((prev) => ({
      ...prev,
      bookings: [booking, ...prev.bookings],
      notifications: [ownerNotif, driverNotif, ...prev.notifications],
    }));
    void syncBookingToFirestore(booking);

    return { ok: true, data: booking };
  };

  const approveBooking = (bookingId: string): ActionResult => {
    const target = db.bookings.find((b) => b.id === bookingId);
    if (!target || !currentUser) return { ok: false, error: 'Booking not found.' };
    if (!canAccessOwnerManagement(currentUser.activeRole, currentUser.uid, target.ownerId)) {
      return { ok: false, error: 'Owner permission required to approve bookings.' };
    }

    const updated: Booking = { ...target, status: 'approved' };
    const driverNotif: AppNotification = {
      id: `notif-${Date.now()}`,
      userId: target.driverId,
      targetRole: 'driver',
      title: 'Booking Approved!',
      message: `${target.ownerName} approved your booking at ${target.listingTitle}. Check-in OTP: ${target.otpCode}.`,
      type: 'booking',
      read: false,
      createdAt: new Date().toISOString(),
      relatedBookingId: target.id,
    };

    setDb((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) => (b.id === bookingId ? updated : b)),
      notifications: [driverNotif, ...prev.notifications],
    }));
    void syncBookingToFirestore(updated);
    return { ok: true };
  };

  const rejectBooking = (bookingId: string): ActionResult => {
    const target = db.bookings.find((b) => b.id === bookingId);
    if (!target || !currentUser) return { ok: false, error: 'Booking not found.' };
    if (!canAccessOwnerManagement(currentUser.activeRole, currentUser.uid, target.ownerId)) {
      return { ok: false, error: 'Owner permission required to reject bookings.' };
    }

    const updated: Booking = { ...target, status: 'rejected', paymentStatus: 'refunded' };
    const driverNotif: AppNotification = {
      id: `notif-${Date.now()}`,
      userId: target.driverId,
      targetRole: 'driver',
      title: 'Booking Declined',
      message: `Your request for ${target.listingTitle} could not be accommodated. Authorization released.`,
      type: 'booking',
      read: false,
      createdAt: new Date().toISOString(),
      relatedBookingId: target.id,
    };

    setDb((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) => (b.id === bookingId ? updated : b)),
      notifications: [driverNotif, ...prev.notifications],
    }));
    void syncBookingToFirestore(updated);
    return { ok: true };
  };

  const cancelBooking = (bookingId: string): ActionResult => {
    const target = db.bookings.find((b) => b.id === bookingId);
    if (!target || !currentUser) return { ok: false, error: 'Booking not found.' };
    if (target.driverId !== currentUser.uid) {
      return { ok: false, error: 'Only the booking driver can cancel this booking.' };
    }
    if (target.status === 'checked-in' || target.status === 'completed') {
      return { ok: false, error: 'Cannot cancel an active or completed parking session.' };
    }

    const updated: Booking = { ...target, status: 'cancelled', paymentStatus: 'refunded' };
    setDb((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) => (b.id === bookingId ? updated : b)),
    }));
    void syncBookingToFirestore(updated);
    return { ok: true };
  };

  const checkInBooking = (bookingId: string, otpInput?: string): ActionResult<Booking> => {
    const target = db.bookings.find((b) => b.id === bookingId);
    if (!target || !currentUser) return { ok: false, error: 'Booking not found.' };

    const isDriver = target.driverId === currentUser.uid;
    const isOwner = target.ownerId === currentUser.uid && currentUser.activeRole === 'owner';
    if (!isDriver && !isOwner) {
      return { ok: false, error: 'Unauthorized to check in this session.' };
    }
    if (target.status !== 'approved' && target.status !== 'pending') {
      return { ok: false, error: `Cannot check in a booking in "${target.status}" state.` };
    }
    if (otpInput !== undefined && otpInput.trim() !== target.otpCode) {
      return { ok: false, error: `Invalid OTP code. Expected ${target.otpCode}.` };
    }

    const checkInAt = new Date().toISOString();
    const updated: Booking = {
      ...target,
      status: 'checked-in',
      checkInAt,
    };

    const notifyBoth: AppNotification[] = [
      {
        id: `notif-${Date.now()}-ci-d`,
        userId: target.driverId,
        targetRole: 'driver',
        title: 'Checked In Successfully',
        message: `Session started at ${target.listingTitle} (${new Date(checkInAt).toLocaleTimeString()}).`,
        type: 'checkin',
        read: false,
        createdAt: checkInAt,
        relatedBookingId: target.id,
      },
      {
        id: `notif-${Date.now()}-ci-o`,
        userId: target.ownerId,
        targetRole: 'owner',
        title: 'Driver Checked In',
        message: `${target.driverName} (${target.vehiclePlate}) checked in at ${target.listingTitle}.`,
        type: 'checkin',
        read: false,
        createdAt: checkInAt,
        relatedBookingId: target.id,
      },
    ];

    setDb((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) => (b.id === bookingId ? updated : b)),
      notifications: [...notifyBoth, ...prev.notifications],
    }));
    void syncBookingToFirestore(updated);
    return { ok: true, data: updated };
  };

  const checkOutBooking = (
    bookingId: string,
    paymentMethod: PaymentRecord['method'] = 'UPI'
  ): ActionResult<Booking> => {
    const target = db.bookings.find((b) => b.id === bookingId);
    if (!target || !currentUser) return { ok: false, error: 'Booking not found.' };

    const isDriver = target.driverId === currentUser.uid;
    const isOwner = target.ownerId === currentUser.uid && currentUser.activeRole === 'owner';
    if (!isDriver && !isOwner) {
      return { ok: false, error: 'Unauthorized to check out this session.' };
    }
    if (target.status !== 'checked-in' || !target.checkInAt) {
      return { ok: false, error: 'Booking must be checked in before checking out.' };
    }

    const listing = db.listings.find((l) => l.id === target.listingId);
    const checkOutAt = new Date().toISOString();

    let finalAmount = target.estimatedAmount;
    let platformFee = target.platformFee;
    let ownerPayout = target.ownerPayout;
    let billNote = `Fixed ${target.plannedHours}h booking • ${target.listingTitle}`;

    if (target.mode === 'actual' && listing) {
      const bill = calculateActualTimeBill(target.checkInAt, checkOutAt, listing.pricing);
      finalAmount = bill.totalAmount;
      platformFee = bill.platformFee;
      ownerPayout = bill.ownerPayout;
      billNote = `Actual-Time ${bill.billableMinutes} min session • ${target.listingTitle}`;
    }

    const updated: Booking = {
      ...target,
      status: 'completed',
      checkOutAt,
      finalAmount,
      platformFee,
      ownerPayout,
      paymentStatus: 'settled',
    };

    const payment: PaymentRecord = {
      id: `pay-${Date.now().toString().slice(-6)}`,
      bookingId: target.id,
      listingId: target.listingId,
      listingTitle: target.listingTitle,
      driverId: target.driverId,
      driverName: target.driverName,
      ownerId: target.ownerId,
      ownerName: target.ownerName,
      amount: finalAmount,
      platformFee,
      ownerNetAmount: ownerPayout,
      mode: target.mode,
      method: paymentMethod,
      status: 'settled',
      timestamp: checkOutAt,
      description: billNote,
    };

    const notifyBoth: AppNotification[] = [
      {
        id: `notif-${Date.now()}-co-d`,
        userId: target.driverId,
        targetRole: 'driver',
        title: 'Checkout Complete & Paid',
        message: `₹${finalAmount} paid via ${paymentMethod} for ${target.listingTitle}.`,
        type: 'checkout',
        read: false,
        createdAt: checkOutAt,
        relatedBookingId: target.id,
      },
      {
        id: `notif-${Date.now()}-co-o`,
        userId: target.ownerId,
        targetRole: 'owner',
        title: 'Earnings Credited',
        message: `₹${ownerPayout} net payout credited from ${target.driverName}'s completed session at ${target.listingTitle}.`,
        type: 'payment',
        read: false,
        createdAt: checkOutAt,
        relatedBookingId: target.id,
      },
    ];

    setDb((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) => (b.id === bookingId ? updated : b)),
      payments: [payment, ...prev.payments],
      notifications: [...notifyBoth, ...prev.notifications],
    }));

    void syncBookingToFirestore(updated);
    void syncPaymentToFirestore(payment);
    return { ok: true, data: updated };
  };

  const addListing = (
    listingInput: Omit<
      ParkingListing,
      'id' | 'ownerId' | 'ownerName' | 'ownerPhone' | 'rating' | 'reviewCount' | 'createdAt'
    >
  ): ActionResult<ParkingListing> => {
    if (!currentUser || !canAccessOwnerManagement(currentUser.activeRole)) {
      return {
        ok: false,
        error: 'Switch to Parking Owner Mode to add and manage parking listings.',
      };
    }

    const newListing: ParkingListing = {
      ...listingInput,
      id: `lst-${Date.now().toString().slice(-6)}`,
      ownerId: currentUser.uid,
      ownerName: currentUser.name,
      ownerPhone: currentUser.phone,
      rating: 5.0,
      reviewCount: 0,
      createdAt: new Date().toISOString(),
    };

    setDb((prev) => ({
      ...prev,
      listings: [newListing, ...prev.listings],
    }));
    void syncListingToFirestore(newListing);
    return { ok: true, data: newListing };
  };

  const updateListing = (
    listingId: string,
    patch: Partial<ParkingListing>
  ): ActionResult => {
    const target = db.listings.find((l) => l.id === listingId);
    if (!target || !currentUser) return { ok: false, error: 'Listing not found.' };
    if (!canAccessOwnerManagement(currentUser.activeRole, currentUser.uid, target.ownerId)) {
      return { ok: false, error: 'Owner permission required to modify this listing.' };
    }

    const updated = { ...target, ...patch };
    setDb((prev) => ({
      ...prev,
      listings: prev.listings.map((l) => (l.id === listingId ? updated : l)),
    }));
    void syncListingToFirestore(updated);
    return { ok: true };
  };

  const deleteListing = (listingId: string): ActionResult => {
    const target = db.listings.find((l) => l.id === listingId);
    if (!target || !currentUser) return { ok: false, error: 'Listing not found.' };
    if (!canAccessOwnerManagement(currentUser.activeRole, currentUser.uid, target.ownerId)) {
      return { ok: false, error: 'Owner permission required to remove this listing.' };
    }

    setDb((prev) => ({
      ...prev,
      listings: prev.listings.filter((l) => l.id !== listingId),
    }));
    return { ok: true };
  };

  const submitParkTrustVerification = (
    listingId: string,
    docs: string[]
  ): ActionResult => {
    const target = db.listings.find((l) => l.id === listingId);
    if (!target || !currentUser) return { ok: false, error: 'Listing not found.' };
    if (!canAccessOwnerManagement(currentUser.activeRole, currentUser.uid, target.ownerId)) {
      return { ok: false, error: 'Owner permission required for ParkTrust verification.' };
    }

    const score = Math.min(99, 70 + docs.length * 9 + (target.cctv ? 4 : 0));
    const badges = ['ID Verified', 'Dimension Checked'];
    if (target.cctv) badges.push('CCTV Live');
    if (target.securityGuard) badges.push('Guard On-Site');
    if (score >= 92) badges.push('ParkTrust Gold');

    const updated: ParkingListing = {
      ...target,
      parkTrust: {
        status: 'verified',
        score,
        documentsSubmitted: docs,
        verifiedAt: new Date().toISOString(),
        badges,
      },
    };

    const notif: AppNotification = {
      id: `notif-${Date.now()}`,
      userId: currentUser.uid,
      targetRole: 'owner',
      title: 'ParkTrust Verified!',
      message: `${target.title} passed ParkTrust AI verification with a score of ${score}/100.`,
      type: 'trust',
      read: false,
      createdAt: new Date().toISOString(),
    };

    setDb((prev) => ({
      ...prev,
      listings: prev.listings.map((l) => (l.id === listingId ? updated : l)),
      notifications: [notif, ...prev.notifications],
    }));
    void syncListingToFirestore(updated);
    return { ok: true };
  };

  const markNotificationRead = (id: string) => {
    setDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  };

  const markAllNotificationsRead = () => {
    if (!currentUser) return;
    setDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.userId === currentUser.uid ? { ...n, read: true } : n
      ),
    }));
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setDb({
      users: SEED_USERS,
      currentUserId: null,
      listings: SEED_LISTINGS,
      bookings: SEED_BOOKINGS,
      payments: SEED_PAYMENTS,
      notifications: SEED_NOTIFICATIONS,
    });
  };

  return (
    <ParkMitraContext.Provider
      value={{
        currentUser,
        users: db.users,
        listings: db.listings,
        bookings: db.bookings,
        payments: db.payments,
        notifications: userNotifications,
        unreadNotificationCount,
        defaultVehicle,
        loginWithEmail,
        loginWithPhoneOtp,
        loginWithGoogle,
        loginDemoUser,
        registerAccount,
        logout,
        setRole,
        switchRole,
        setLanguage,
        updateProfileInfo,
        addVehicle,
        removeVehicle,
        setDefaultVehicle,
        createBooking,
        approveBooking,
        rejectBooking,
        cancelBooking,
        checkInBooking,
        checkOutBooking,
        addListing,
        updateListing,
        deleteListing,
        submitParkTrustVerification,
        markNotificationRead,
        markAllNotificationsRead,
        resetDemoData,
      }}
    >
      {children}
    </ParkMitraContext.Provider>
  );
}

export function useParkMitra() {
  const ctx = useContext(ParkMitraContext);
  if (!ctx) {
    throw new Error('useParkMitra must be used within a ParkMitraProvider');
  }
  return ctx;
}
