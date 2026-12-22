import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { toast } from 'sonner';
import type {
  Garment,
  Customer,
  Booking,
  PaymentRecord,
  CleaningRecord,
  ActivityLog,
  StaffUser,
  AppSettings,
  BookingStatus,
  CleaningStatus,
  GarmentCondition,
  AvailabilityStatus,
  NavRoute,
  UserRole,
} from '@/types';
import { INITIAL_STATE, type AppState } from '@/data/seed';
import { loadFromStorage, saveToStorage, clearStorage } from '@/services/storage';
import {
  generateGarmentId,
  generateQRToken,
  todayISO,
  checkBookingOverlap,
  formatINR,
} from '@/lib/utils';

interface NavigationState {
  route: NavRoute;
  garmentId?: string;
  scannedToken?: string;
  bookingPrefillGarmentId?: string;
}

interface StoreContextValue {
  // State
  garments: Garment[];
  customers: Customer[];
  bookings: Booking[];
  payments: PaymentRecord[];
  cleaningRecords: CleaningRecord[];
  activityLogs: ActivityLog[];
  staffUsers: StaffUser[];
  settings: AppSettings;
  nav: NavigationState;
  sidebarOpen: boolean;
  quickScanOpen: boolean;

  // Navigation
  navigate: (route: NavRoute, opts?: Omit<NavigationState, 'route'>) => void;
  openGarment: (garmentId: string, scannedToken?: string) => void;
  setSidebarOpen: (open: boolean) => void;
  setQuickScanOpen: (open: boolean) => void;

  // Garment Actions
  addGarment: (input: Omit<Garment, 'id' | 'qrToken' | 'qrEnabled' | 'qrGeneratedAt' | 'qrPrintCount' | 'qrDisabledHistory' | 'createdAt' | 'totalRentals'>) => Garment;
  updateGarment: (id: string, patch: Partial<Garment>) => void;
  archiveGarment: (id: string) => void;
  deleteGarment: (id: string) => void;
  markGarmentStatus: (id: string, status: AvailabilityStatus, note?: string) => void;

  // QR Actions
  recordQRPrint: (ids: string[]) => void;
  regenerateQRToken: (garmentId: string, reason: string) => string;
  toggleQREnabled: (garmentId: string, enabled: boolean, reason?: string) => void;
  resolveQRScan: (raw: string) => { garment?: Garment; status: 'valid' | 'disabled' | 'revoked' | 'not-found'; token?: string };

  // Customer Actions
  addCustomer: (input: Omit<Customer, 'id' | 'createdAt'>) => Customer;
  updateCustomer: (id: string, patch: Partial<Customer>) => void;
  deleteCustomer: (id: string) => void;

  // Booking Actions
  createBooking: (input: {
    customerId: string;
    garmentId: string;
    eventDate: string;
    pickupDate: string;
    expectedReturnDate: string;
    rentalAmount: number;
    securityDeposit: number;
    advancePaid: number;
    discount: number;
    status: BookingStatus;
    notes: string;
    paymentMethod?: PaymentRecord['method'];
  }) => { booking?: Booking; error?: string };
  updateBookingStatus: (bookingId: string, status: BookingStatus) => void;
  recordPayment: (input: Omit<PaymentRecord, 'id' | 'date'> & { date?: string }) => void;

  // Issue & Return Workflows
  issueGarment: (input: {
    bookingId: string;
    condition: GarmentCondition;
    photos: string[];
    balanceCollected: number;
    paymentMethod: PaymentRecord['method'];
    notes: string;
  }) => void;
  returnGarment: (input: {
    bookingId: string;
    returnDate: string;
    condition: GarmentCondition;
    photos: string[];
    missingAccessories: string;
    lateFee: number;
    damageCharge: number;
    notes: string;
    sendToCleaning: boolean;
    cleaningType?: CleaningRecord['vendorOrType'];
  }) => void;

  // Cleaning & Maintenance
  createCleaningRecord: (input: Omit<CleaningRecord, 'id' | 'createdAt'>) => CleaningRecord;
  updateCleaningRecord: (id: string, patch: Partial<CleaningRecord>) => void;
  advanceCleaningStatus: (id: string, status: CleaningStatus) => void;

  // Settings & Staff
  updateSettings: (patch: Partial<AppSettings>) => void;
  addStaffUser: (input: Omit<StaffUser, 'id' | 'lastActive'>) => void;
  toggleStaffActive: (id: string) => void;
  setRole: (role: UserRole) => void;
  resetDemoData: () => void;

  // Auth (demo login)
  isAuthenticated: boolean;
  login: (staffId: string) => void;
  logout: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function makeId(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
}

function parseHashRoute(): NavigationState {
  if (typeof window === 'undefined') return { route: 'dashboard' };
  const hash = window.location.hash;
  if (!hash) return { route: 'dashboard' };
  const gMatch = hash.match(/^#\/garments\/([^?&#]+)(?:\?token=([^&#]+))?/i);
  if (gMatch) {
    return {
      route: 'garment-detail',
      garmentId: decodeURIComponent(gMatch[1]),
      scannedToken: gMatch[2] ? decodeURIComponent(gMatch[2]) : undefined,
    };
  }
  const simple = hash.replace(/^#\/?/, '').split('?')[0] as NavRoute;
  const validRoutes: NavRoute[] = [
    'dashboard',
    'inventory',
    'scanner',
    'bookings',
    'customers',
    'returns',
    'cleaning',
    'qr-tags',
    'reports',
    'settings',
  ];
  if (validRoutes.includes(simple)) return { route: simple };
  return { route: 'dashboard' };
}

const AUTH_STORAGE_KEY = 'gj5_fashion_auth_v1';

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(() => loadFromStorage<AppState>(INITIAL_STATE));
  const [nav, setNav] = useState<NavigationState>(() => parseHashRoute());
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [quickScanOpen, setQuickScanOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(AUTH_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });

  // Persist to localStorage on change
  useEffect(() => {
    saveToStorage(state);
  }, [state]);

  // Listen to browser hash changes (real QR URL navigation!)
  useEffect(() => {
    const onHash = () => setNav(parseHashRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const pushActivity = useCallback(
    (
      prev: AppState,
      entry: Omit<ActivityLog, 'id' | 'timestamp' | 'actor'>
    ): ActivityLog[] => {
      const next: ActivityLog = {
        ...entry,
        id: makeId('ACT'),
        timestamp: new Date().toISOString(),
        actor: prev.settings.currentUserName,
      };
      return [next, ...prev.activityLogs].slice(0, 50);
    },
    []
  );

  const navigate = useCallback((route: NavRoute, opts?: Omit<NavigationState, 'route'>) => {
    setNav({ route, ...opts });
    setSidebarOpen(false);
    if (route === 'garment-detail' && opts?.garmentId) {
      const qs = opts.scannedToken ? `?token=${encodeURIComponent(opts.scannedToken)}` : '';
      window.location.hash = `#/garments/${encodeURIComponent(opts.garmentId)}${qs}`;
    } else {
      window.location.hash = `#/${route}`;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openGarment = useCallback(
    (garmentId: string, scannedToken?: string) => {
      navigate('garment-detail', { garmentId, scannedToken });
    },
    [navigate]
  );

  // ── Garments ──────────────────────────────────────────
  const addGarment: StoreContextValue['addGarment'] = (input) => {
    const newId = generateGarmentId(
      input.category,
      state.garments.map((g) => g.id)
    );
    const token = generateQRToken();
    const garment: Garment = {
      ...input,
      id: newId,
      qrToken: token,
      qrEnabled: true,
      qrGeneratedAt: new Date().toISOString(),
      qrPrintCount: 0,
      qrDisabledHistory: [],
      createdAt: todayISO(),
      totalRentals: 0,
    };
    setState((prev) => ({
      ...prev,
      garments: [garment, ...prev.garments],
      activityLogs: pushActivity(prev, {
        type: 'inventory',
        title: 'New garment added & QR generated',
        description: `${garment.name} (${garment.id}) added to ${garment.category}.`,
        garmentId: garment.id,
      }),
    }));
    toast.success(`Added ${garment.name}`, {
      description: `ID: ${garment.id} · Unique QR token generated.`,
    });
    return garment;
  };

  const updateGarment: StoreContextValue['updateGarment'] = (id, patch) => {
    setState((prev) => ({
      ...prev,
      garments: prev.garments.map((g) => (g.id === id ? { ...g, ...patch } : g)),
      activityLogs: pushActivity(prev, {
        type: 'inventory',
        title: 'Garment updated',
        description: `Updated details for ${id}.`,
        garmentId: id,
      }),
    }));
    toast.success('Garment updated successfully');
  };

  const archiveGarment: StoreContextValue['archiveGarment'] = (id) => {
    setState((prev) => ({
      ...prev,
      garments: prev.garments.map((g) =>
        g.id === id ? { ...g, status: 'Archived', qrEnabled: false } : g
      ),
      activityLogs: pushActivity(prev, {
        type: 'inventory',
        title: 'Garment archived',
        description: `${id} moved to archive.`,
        garmentId: id,
      }),
    }));
    toast.info('Garment archived');
  };

  const deleteGarment: StoreContextValue['deleteGarment'] = (id) => {
    setState((prev) => ({
      ...prev,
      garments: prev.garments.filter((g) => g.id !== id),
      activityLogs: pushActivity(prev, {
        type: 'inventory',
        title: 'Garment removed',
        description: `${id} permanently removed from inventory.`,
      }),
    }));
    toast.success('Garment removed from inventory');
  };

  const markGarmentStatus: StoreContextValue['markGarmentStatus'] = (id, status, note) => {
    setState((prev) => {
      const target = prev.garments.find((g) => g.id === id);
      return {
        ...prev,
        garments: prev.garments.map((g) =>
          g.id === id
            ? {
                ...g,
                status,
                condition: status === 'Available' && g.condition === 'Needs Repair' ? 'Good' : g.condition,
              }
            : g
        ),
        activityLogs: pushActivity(prev, {
          type: status === 'Under Cleaning' || status === 'Under Repair' ? 'cleaning' : 'inventory',
          title: `Status changed to ${status}`,
          description: note || `${target?.name || id} marked as ${status}.`,
          garmentId: id,
        }),
      };
    });
    toast.success(`Garment marked as ${status}`);
  };

  // ── QR Management ─────────────────────────────────────
  const recordQRPrint: StoreContextValue['recordQRPrint'] = (ids) => {
    const idSet = new Set(ids);
    setState((prev) => ({
      ...prev,
      garments: prev.garments.map((g) =>
        idSet.has(g.id) ? { ...g, qrPrintCount: g.qrPrintCount + 1 } : g
      ),
      activityLogs: pushActivity(prev, {
        type: 'qr',
        title: ids.length === 1 ? 'QR hang tag printed' : `${ids.length} QR hang tags printed`,
        description: ids.length === 1 ? `Printed hang tag for ${ids[0]}.` : `Bulk printed ${ids.length} garment tags.`,
        garmentId: ids.length === 1 ? ids[0] : undefined,
      }),
    }));
  };

  const regenerateQRToken: StoreContextValue['regenerateQRToken'] = (garmentId, reason) => {
    const newToken = generateQRToken();
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      garments: prev.garments.map((g) => {
        if (g.id !== garmentId) return g;
        return {
          ...g,
          qrDisabledHistory: [
            {
              token: g.qrToken,
              createdAt: g.qrGeneratedAt,
              disabledAt: now,
              reason: reason || 'Lost or damaged tag replaced',
            },
            ...g.qrDisabledHistory,
          ],
          qrToken: newToken,
          qrEnabled: true,
          qrGeneratedAt: now,
        };
      }),
      activityLogs: pushActivity(prev, {
        type: 'qr',
        title: 'QR tag regenerated',
        description: `Old token revoked for ${garmentId}. Reason: ${reason || 'Replaced'}.`,
        garmentId,
      }),
    }));
    toast.success('New QR token generated', {
      description: 'Previous tag has been permanently revoked for security.',
    });
    return newToken;
  };

  const toggleQREnabled: StoreContextValue['toggleQREnabled'] = (garmentId, enabled, reason) => {
    setState((prev) => ({
      ...prev,
      garments: prev.garments.map((g) => (g.id === garmentId ? { ...g, qrEnabled: enabled } : g)),
      activityLogs: pushActivity(prev, {
        type: 'qr',
        title: enabled ? 'QR tag reactivated' : 'QR tag disabled',
        description: `${garmentId} tag ${enabled ? 'enabled' : 'disabled'}${reason ? ` (${reason})` : ''}.`,
        garmentId,
      }),
    }));
    toast.info(enabled ? 'QR tag enabled' : 'QR tag disabled');
  };

  const resolveQRScan: StoreContextValue['resolveQRScan'] = (raw) => {
    const cleaned = raw.trim();
    // Parse URL format or direct ID/token
    const urlMatch = cleaned.match(/#\/garments\/([^?&#]+)(?:\?token=([^&#]+))?/i);
    const parsedId = urlMatch ? decodeURIComponent(urlMatch[1]).toUpperCase() : undefined;
    const parsedToken = urlMatch?.[2]
      ? decodeURIComponent(urlMatch[2]).toUpperCase()
      : /^GJ5QR-/i.test(cleaned)
      ? cleaned.toUpperCase()
      : undefined;

    if (parsedToken) {
      const exact = state.garments.find((g) => g.qrToken.toUpperCase() === parsedToken);
      if (exact) {
        if (!exact.qrEnabled) return { garment: exact, status: 'disabled', token: parsedToken };
        return { garment: exact, status: 'valid', token: parsedToken };
      }
      const revokedOwner = state.garments.find((g) =>
        g.qrDisabledHistory.some((h) => h.token.toUpperCase() === parsedToken)
      );
      if (revokedOwner) {
        return { garment: revokedOwner, status: 'revoked', token: parsedToken };
      }
    }

    const byId = state.garments.find(
      (g) =>
        g.id.toUpperCase() === (parsedId || cleaned.toUpperCase()) ||
        g.name.toLowerCase().includes(cleaned.toLowerCase())
    );
    if (byId) {
      if (!byId.qrEnabled) return { garment: byId, status: 'disabled', token: byId.qrToken };
      return { garment: byId, status: 'valid', token: byId.qrToken };
    }

    return { status: 'not-found', token: parsedToken };
  };

  // ── Customers ─────────────────────────────────────────
  const addCustomer: StoreContextValue['addCustomer'] = (input) => {
    const customer: Customer = {
      ...input,
      id: `CUST-${101 + state.customers.length + Math.floor(Math.random() * 20)}`,
      createdAt: todayISO(),
    };
    setState((prev) => ({
      ...prev,
      customers: [customer, ...prev.customers],
      activityLogs: pushActivity(prev, {
        type: 'customer',
        title: 'Customer registered',
        description: `${customer.name} (${customer.mobile}) added to database.`,
      }),
    }));
    toast.success(`Customer ${customer.name} registered`);
    return customer;
  };

  const updateCustomer: StoreContextValue['updateCustomer'] = (id, patch) => {
    setState((prev) => ({
      ...prev,
      customers: prev.customers.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
    toast.success('Customer profile updated');
  };

  const deleteCustomer: StoreContextValue['deleteCustomer'] = (id) => {
    setState((prev) => ({
      ...prev,
      customers: prev.customers.filter((c) => c.id !== id),
    }));
    toast.success('Customer deleted');
  };

  // ── Bookings ──────────────────────────────────────────
  const createBooking: StoreContextValue['createBooking'] = (input) => {
    if (input.status !== 'Enquiry' && input.status !== 'Cancelled') {
      const conflict = checkBookingOverlap(
        state.bookings,
        input.garmentId,
        input.pickupDate,
        input.expectedReturnDate
      );
      if (conflict) {
        return {
          error: `Date conflict! This garment is already reserved (${conflict.id}) from ${conflict.pickupDate} to ${conflict.expectedReturnDate}.`,
        };
      }
    }

    const num = 101 + state.bookings.length;
    const bookingId = `BK-2026-${num}`;
    const booking: Booking = {
      id: bookingId,
      customerId: input.customerId,
      garmentId: input.garmentId,
      eventDate: input.eventDate,
      pickupDate: input.pickupDate,
      expectedReturnDate: input.expectedReturnDate,
      rentalAmount: input.rentalAmount,
      securityDeposit: input.securityDeposit,
      advancePaid: input.advancePaid,
      balancePaid: 0,
      lateFee: 0,
      damageCharge: 0,
      discount: input.discount,
      status: input.advancePaid > 0 && input.status === 'Confirmed' ? 'Advance Paid' : input.status,
      notes: input.notes,
      createdAt: todayISO(),
      createdBy: state.settings.currentUserName,
    };

    const customer = state.customers.find((c) => c.id === input.customerId);
    const garment = state.garments.find((g) => g.id === input.garmentId);

    setState((prev) => {
      const newPayments = [...prev.payments];
      if (input.advancePaid > 0) {
        newPayments.unshift({
          id: makeId('PAY'),
          bookingId,
          customerId: input.customerId,
          amount: input.advancePaid,
          type: 'Advance',
          method: input.paymentMethod || 'UPI',
          date: todayISO(),
          note: `Showroom booking advance (${bookingId})`,
        });
      }
      const shouldMarkBooked =
        ['Confirmed', 'Advance Paid', 'Ready for Pickup'].includes(booking.status) &&
        garment?.status === 'Available';

      return {
        ...prev,
        bookings: [booking, ...prev.bookings],
        payments: newPayments,
        garments: shouldMarkBooked
          ? prev.garments.map((g) => (g.id === input.garmentId ? { ...g, status: 'Booked' } : g))
          : prev.garments,
        activityLogs: pushActivity(prev, {
          type: 'booking',
          title: `Booking ${bookingId} created`,
          description: `${customer?.name || 'Customer'} booked ${garment?.name || input.garmentId} (${booking.status}).`,
          garmentId: input.garmentId,
          bookingId,
        }),
      };
    });

    toast.success(`Booking ${bookingId} confirmed!`, {
      description: `Receipt ready for ${customer?.name || 'customer'}.`,
    });
    return { booking };
  };

  const updateBookingStatus: StoreContextValue['updateBookingStatus'] = (bookingId, status) => {
    setState((prev) => {
      const b = prev.bookings.find((x) => x.id === bookingId);
      if (!b) return prev;
      let garmentPatch: AvailabilityStatus | undefined;
      if (status === 'Cancelled' || status === 'Returned') garmentPatch = 'Available';
      if (status === 'Issued' || status === 'Overdue') garmentPatch = 'Rented';
      if (status === 'Confirmed' || status === 'Advance Paid' || status === 'Ready for Pickup')
        garmentPatch = 'Booked';

      return {
        ...prev,
        bookings: prev.bookings.map((x) => (x.id === bookingId ? { ...x, status } : x)),
        garments: garmentPatch
          ? prev.garments.map((g) =>
              g.id === b.garmentId && g.status !== 'Under Cleaning' && g.status !== 'Under Repair'
                ? { ...g, status: garmentPatch! }
                : g
            )
          : prev.garments,
        activityLogs: pushActivity(prev, {
          type: 'booking',
          title: `Booking ${bookingId} → ${status}`,
          description: `Status updated by ${prev.settings.currentUserName}.`,
          garmentId: b.garmentId,
          bookingId,
        }),
      };
    });
    toast.success(`Booking updated to ${status}`);
  };

  const recordPayment: StoreContextValue['recordPayment'] = (input) => {
    const payment: PaymentRecord = {
      ...input,
      id: makeId('PAY'),
      date: input.date || todayISO(),
    };
    setState((prev) => ({
      ...prev,
      payments: [payment, ...prev.payments],
      bookings: prev.bookings.map((b) => {
        if (b.id !== input.bookingId) return b;
        if (input.type === 'Advance') {
          return { ...b, advancePaid: b.advancePaid + input.amount };
        }
        return { ...b, balancePaid: b.balancePaid + input.amount };
      }),
      activityLogs: pushActivity(prev, {
        type: 'payment',
        title: `Payment recorded (${formatINR(input.amount)})`,
        description: `${input.type} via ${input.method} for ${input.bookingId}.`,
        bookingId: input.bookingId,
      }),
    }));
    toast.success(`Recorded ${formatINR(input.amount)} via ${input.method}`);
  };

  // ── Issue & Return ────────────────────────────────────
  const issueGarment: StoreContextValue['issueGarment'] = ({
    bookingId,
    condition,
    photos,
    balanceCollected,
    paymentMethod,
    notes,
  }) => {
    setState((prev) => {
      const b = prev.bookings.find((x) => x.id === bookingId);
      if (!b) return prev;
      const g = prev.garments.find((x) => x.id === b.garmentId);
      const c = prev.customers.find((x) => x.id === b.customerId);
      const payments = [...prev.payments];
      if (balanceCollected > 0) {
        payments.unshift({
          id: makeId('PAY'),
          bookingId,
          customerId: b.customerId,
          amount: balanceCollected,
          type: 'Balance',
          method: paymentMethod,
          date: todayISO(),
          note: 'Collected at garment handover',
        });
      }
      return {
        ...prev,
        bookings: prev.bookings.map((x) =>
          x.id === bookingId
            ? {
                ...x,
                status: 'Issued',
                balancePaid: x.balancePaid + balanceCollected,
                issueCondition: condition,
                issuePhotos: photos,
                issueNotes: notes,
                issuedAt: new Date().toISOString(),
                issuedBy: prev.settings.currentUserName,
              }
            : x
        ),
        garments: prev.garments.map((x) =>
          x.id === b.garmentId
            ? { ...x, status: 'Rented', condition, totalRentals: x.totalRentals + 1 }
            : x
        ),
        payments,
        activityLogs: pushActivity(prev, {
          type: 'issue',
          title: 'Garment issued to customer',
          description: `${g?.name || b.garmentId} handed over to ${c?.name || 'customer'} (${bookingId}).`,
          garmentId: b.garmentId,
          bookingId,
        }),
      };
    });
    toast.success('Garment issued & marked Rented!');
  };

  const returnGarment: StoreContextValue['returnGarment'] = ({
    bookingId,
    returnDate,
    condition,
    photos,
    missingAccessories,
    lateFee,
    damageCharge,
    notes,
    sendToCleaning,
    cleaningType,
  }) => {
    setState((prev) => {
      const b = prev.bookings.find((x) => x.id === bookingId);
      if (!b) return prev;
      const g = prev.garments.find((x) => x.id === b.garmentId);
      const c = prev.customers.find((x) => x.id === b.customerId);
      const nextGarmentStatus: AvailabilityStatus = sendToCleaning
        ? condition === 'Needs Repair'
          ? 'Under Repair'
          : 'Under Cleaning'
        : 'Available';

      const cleaningRecords = [...prev.cleaningRecords];
      if (sendToCleaning) {
        cleaningRecords.unshift({
          id: makeId('CLN'),
          garmentId: b.garmentId,
          bookingId,
          cleaningDate: returnDate,
          status: condition === 'Needs Repair' ? 'Under Repair' : 'Waiting for Cleaning',
          cost: condition === 'Needs Repair' ? 450 : 500,
          staffMember: prev.settings.currentUserName,
          vendorOrType: cleaningType || (condition === 'Needs Repair' ? 'Embroidery Repair' : 'Premium Dry Cleaner'),
          notes: notes || (missingAccessories ? `Missing: ${missingAccessories}` : 'Post-rental routine care.'),
          createdAt: todayISO(),
        });
      }

      return {
        ...prev,
        bookings: prev.bookings.map((x) =>
          x.id === bookingId
            ? {
                ...x,
                status: 'Returned',
                actualReturnDate: returnDate,
                returnCondition: condition,
                returnPhotos: photos,
                missingAccessories,
                lateFee,
                damageCharge,
                returnNotes: notes,
                returnedAt: new Date().toISOString(),
                returnedBy: prev.settings.currentUserName,
              }
            : x
        ),
        garments: prev.garments.map((x) =>
          x.id === b.garmentId ? { ...x, status: nextGarmentStatus, condition } : x
        ),
        cleaningRecords,
        activityLogs: pushActivity(prev, {
          type: 'return',
          title: sendToCleaning ? 'Returned & queued for cleaning' : 'Garment returned',
          description: `${g?.name || b.garmentId} returned by ${c?.name || 'customer'} in ${condition} condition.`,
          garmentId: b.garmentId,
          bookingId,
        }),
      };
    });
    toast.success(
      sendToCleaning ? 'Return processed & sent to Cleaning queue' : 'Return completed — garment is Available'
    );
  };

  // ── Cleaning & Maintenance ────────────────────────────
  const createCleaningRecord: StoreContextValue['createCleaningRecord'] = (input) => {
    const rec: CleaningRecord = {
      ...input,
      id: makeId('CLN'),
      createdAt: todayISO(),
    };
    const nextGarmentStatus: AvailabilityStatus =
      input.status === 'Under Repair'
        ? 'Under Repair'
        : input.status === 'Quality Check'
        ? 'Quality Check'
        : input.status === 'Available'
        ? 'Available'
        : 'Under Cleaning';
    setState((prev) => ({
      ...prev,
      cleaningRecords: [rec, ...prev.cleaningRecords],
      garments: prev.garments.map((g) =>
        g.id === input.garmentId ? { ...g, status: nextGarmentStatus } : g
      ),
      activityLogs: pushActivity(prev, {
        type: 'cleaning',
        title: `Sent to ${input.vendorOrType}`,
        description: `${input.garmentId} logged for ${input.status} (${formatINR(input.cost)}).`,
        garmentId: input.garmentId,
      }),
    }));
    toast.success('Maintenance task created');
    return rec;
  };

  const updateCleaningRecord: StoreContextValue['updateCleaningRecord'] = (id, patch) => {
    setState((prev) => ({
      ...prev,
      cleaningRecords: prev.cleaningRecords.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
    toast.success('Maintenance record updated');
  };

  const advanceCleaningStatus: StoreContextValue['advanceCleaningStatus'] = (id, status) => {
    setState((prev) => {
      const rec = prev.cleaningRecords.find((r) => r.id === id);
      if (!rec) return prev;
      const gStatus: AvailabilityStatus =
        status === 'Available'
          ? 'Available'
          : status === 'Under Repair'
          ? 'Under Repair'
          : status === 'Quality Check'
          ? 'Quality Check'
          : 'Under Cleaning';
      return {
        ...prev,
        cleaningRecords: prev.cleaningRecords.map((r) =>
          r.id === id
            ? {
                ...r,
                status,
                completionDate: status === 'Available' || status === 'Cleaning Completed' ? todayISO() : r.completionDate,
              }
            : r
        ),
        garments: prev.garments.map((g) =>
          g.id === rec.garmentId
            ? {
                ...g,
                status: gStatus,
                condition: status === 'Available' && g.condition === 'Needs Repair' ? 'Good' : g.condition,
              }
            : g
        ),
        activityLogs: pushActivity(prev, {
          type: 'cleaning',
          title: `Care status → ${status}`,
          description: `${rec.garmentId} moved to ${status}.`,
          garmentId: rec.garmentId,
        }),
      };
    });
    toast.success(`Moved to ${status}`);
  };

  // ── Settings & Staff ──────────────────────────────────
  const updateSettings: StoreContextValue['updateSettings'] = (patch) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
    toast.success('Settings saved');
  };

  const addStaffUser: StoreContextValue['addStaffUser'] = (input) => {
    const user: StaffUser = {
      ...input,
      id: makeId('STF'),
      lastActive: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      staffUsers: [...prev.staffUsers, user],
    }));
    toast.success(`Staff member ${user.name} added`);
  };

  const toggleStaffActive: StoreContextValue['toggleStaffActive'] = (id) => {
    setState((prev) => ({
      ...prev,
      staffUsers: prev.staffUsers.map((u) => (u.id === id ? { ...u, active: !u.active } : u)),
    }));
  };

  const setRole: StoreContextValue['setRole'] = (role) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, currentRole: role },
    }));
    toast.info(`Switched view role to ${role}`);
  };

  const resetDemoData = () => {
    clearStorage();
    setState(INITIAL_STATE);
    toast.success('Demo data reset to factory defaults');
  };

  // ── Auth (demo login) ──────────────────────────────────
  const login: StoreContextValue['login'] = (staffId) => {
    const staff = state.staffUsers.find((u) => u.id === staffId);
    if (!staff) return;
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, currentRole: staff.role, currentUserName: staff.name },
      staffUsers: prev.staffUsers.map((u) =>
        u.id === staffId ? { ...u, lastActive: new Date().toISOString() } : u
      ),
    }));
    setIsAuthenticated(true);
    try {
      sessionStorage.setItem(AUTH_STORAGE_KEY, '1');
    } catch {
      // ignore
    }
    toast.success(`Welcome, ${staff.name}`, { description: `Signed in as ${staff.role}.` });
  };

  const logout: StoreContextValue['logout'] = () => {
    setIsAuthenticated(false);
    try {
      sessionStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // ignore
    }
    toast.info('Signed out');
  };

  return (
    <StoreContext.Provider
      value={{
        garments: state.garments,
        customers: state.customers,
        bookings: state.bookings,
        payments: state.payments,
        cleaningRecords: state.cleaningRecords,
        activityLogs: state.activityLogs,
        staffUsers: state.staffUsers,
        settings: state.settings,
        nav,
        sidebarOpen,
        quickScanOpen,
        navigate,
        openGarment,
        setSidebarOpen,
        setQuickScanOpen,
        addGarment,
        updateGarment,
        archiveGarment,
        deleteGarment,
        markGarmentStatus,
        recordQRPrint,
        regenerateQRToken,
        toggleQREnabled,
        resolveQRScan,
        addCustomer,
        updateCustomer,
        deleteCustomer,
        createBooking,
        updateBookingStatus,
        recordPayment,
        issueGarment,
        returnGarment,
        createCleaningRecord,
        updateCleaningRecord,
        advanceCleaningStatus,
        updateSettings,
        addStaffUser,
        toggleStaffActive,
        setRole,
        resetDemoData,
        isAuthenticated,
        login,
        logout,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
