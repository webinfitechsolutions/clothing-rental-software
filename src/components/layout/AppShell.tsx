import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Shirt,
  QrCode,
  CalendarCheck,
  Users,
  ArrowLeftRight,
  Sparkles,
  Tags,
  BarChart3,
  Settings,
  Menu,
  X,
  Bell,
  Search,
  MapPin,
  AlertCircle,
  Clock,
  Crown,
  LogOut,
} from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import type { NavRoute, UserRole } from '@/types';
import { cn, formatRelativeTime } from '@/lib/utils';
import { QuickScanModal } from '@/components/qr/QRScannerModal';

interface NavItem {
  id: NavRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeKey?: 'overdue' | 'cleaning' | 'bookings';
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'inventory', label: 'Inventory Management', icon: Shirt },
  { id: 'scanner', label: 'QR Code Scanner', icon: QrCode },
  { id: 'bookings', label: 'Bookings', icon: CalendarCheck, badgeKey: 'bookings' },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'returns', label: 'Returns & Exchanges', icon: ArrowLeftRight, badgeKey: 'overdue' },
  { id: 'cleaning', label: 'Cleaning & Maintenance', icon: Sparkles, badgeKey: 'cleaning' },
  { id: 'qr-tags', label: 'QR Tag Management', icon: Tags },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

// Which nav routes each role is allowed to see. Owner sees everything.
const ROLE_NAV_ACCESS: Record<UserRole, NavRoute[]> = {
  Owner: [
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
  ],
  Manager: [
    'dashboard',
    'inventory',
    'scanner',
    'bookings',
    'customers',
    'returns',
    'cleaning',
    'qr-tags',
    'reports',
  ],
  Stylist: ['dashboard', 'inventory', 'scanner', 'bookings', 'customers', 'returns', 'qr-tags'],
  'Quality Staff': ['dashboard', 'scanner', 'returns', 'cleaning', 'qr-tags'],
};

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    nav,
    navigate,
    sidebarOpen,
    setSidebarOpen,
    setQuickScanOpen,
    bookings,
    garments,
    cleaningRecords,
    activityLogs,
    settings,
    setRole,
    openGarment,
    logout,
  } = useStore();

  const [notifOpen, setNotifOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const overdueCount = bookings.filter((b) => b.status === 'Overdue').length;
  const activeCleaningCount = cleaningRecords.filter((r) => r.status !== 'Available').length;
  const activeBookingsCount = bookings.filter((b) =>
    ['Confirmed', 'Advance Paid', 'Ready for Pickup', 'Issued', 'Overdue'].includes(b.status)
  ).length;

  const badgeMap: Record<string, number> = {
    overdue: overdueCount,
    cleaning: activeCleaningCount,
    bookings: activeBookingsCount,
  };

  const allowedRoutes = ROLE_NAV_ACCESS[settings.currentRole];
  const visibleNavItems = NAV_ITEMS.filter((item) => allowedRoutes.includes(item.id));

  // If the current role can't access the active route (e.g. switched role mid-session), bounce to dashboard.
  useEffect(() => {
    const effectiveRoute = nav.route === 'garment-detail' ? 'inventory' : nav.route;
    if (!allowedRoutes.includes(effectiveRoute)) {
      navigate('dashboard');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.currentRole, nav.route]);

  const quickResults =
    globalQuery.trim().length > 1
      ? garments
          .filter(
            (g) =>
              g.name.toLowerCase().includes(globalQuery.toLowerCase()) ||
              g.id.toLowerCase().includes(globalQuery.toLowerCase()) ||
              g.category.toLowerCase().includes(globalQuery.toLowerCase())
          )
          .slice(0, 5)
      : [];

  return (
    <div className="min-h-screen flex bg-[#F7F4EE] text-[#18243A]">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#101929]/60 backdrop-blur-xs lg:hidden no-print"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Deep Navy Luxury Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-[268px] bg-[#18243A] text-white flex flex-col transition-transform duration-300 lg:translate-x-0 lg:sticky lg:top-0 lg:h-screen no-print border-r border-[#C6A16B]/15',
          sidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        )}
      >
        {/* Brand Block */}
        <div className="px-5 pt-6 pb-5 border-b border-white/10">
          <div className="flex items-center justify-between">
            <button
              onClick={() => navigate('dashboard')}
              className="flex items-center gap-3 text-left cursor-pointer group min-w-0"
            >
              <div>
                <p className="font-display text-xl font-bold tracking-[0.06em] text-white leading-tight group-hover:text-[#DFC59A] transition-colors">
                  {settings.businessName}
                </p>
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#C6A16B] mt-1 font-semibold">
                  Rental Showroom
                </p>
              </div>
            </button>
            <button
              className="lg:hidden text-white/70 hover:text-white p-1"
              onClick={() => setSidebarOpen(false)}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="mt-3.5 flex items-center gap-1.5 text-[11px] text-white/60 bg-white/5 rounded-lg px-2.5 py-1.5 border border-white/5">
            <MapPin className="h-3 w-3 text-[#C6A16B] shrink-0" />
            <span className="truncate">{settings.city}</span>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active =
              nav.route === item.id ||
              (item.id === 'inventory' && nav.route === 'garment-detail');
            const badge = item.badgeKey ? badgeMap[item.badgeKey] : 0;

            return (
              <button
                key={item.id}
                onClick={() => navigate(item.id)}
                className={cn(
                  'w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-150 cursor-pointer group',
                  active
                    ? 'bg-gradient-to-r from-[#C6A16B]/22 to-[#C6A16B]/5 text-[#F2DEC0] border border-[#C6A16B]/30 shadow-xs'
                    : 'text-white/72 hover:text-white hover:bg-white/6 border border-transparent'
                )}
              >
                <Icon
                  className={cn(
                    'h-4.5 w-4.5 shrink-0 transition-colors',
                    active ? 'text-[#C6A16B]' : 'text-white/55 group-hover:text-[#C6A16B]'
                  )}
                />
                <span className="flex-1 text-left truncate">{item.label}</span>
                {badge > 0 && (
                  <span
                    className={cn(
                      'px-1.5 py-0.5 text-[10px] font-bold rounded-full leading-none',
                      item.badgeKey === 'overdue'
                        ? 'bg-rose-500 text-white'
                        : 'bg-[#C6A16B]/25 text-[#DFC59A]'
                    )}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Role Switcher (great for showroom owner demo!) */}
        <div className="p-4 border-t border-white/10 bg-[#131E31]">
          <div className="flex items-center gap-2.5 mb-2.5">
            <div className="h-9 w-9 rounded-full bg-[#C6A16B]/20 border border-[#C6A16B]/40 flex items-center justify-center text-[#DFC59A] shrink-0">
              <Crown className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate">{settings.currentUserName}</p>
              <p className="text-[10px] text-[#C6A16B] uppercase tracking-wider font-medium">
                {settings.currentRole} Access
              </p>
            </div>
          </div>
          <select
            value={settings.currentRole}
            onChange={(e) => setRole(e.target.value as UserRole)}
            aria-label="Switch Demo Role"
            className="w-full h-8 rounded-lg bg-white/8 border border-white/15 px-2.5 text-[11px] text-white/90 focus:outline-none focus:border-[#C6A16B] cursor-pointer"
          >
            <option value="Owner" className="text-[#18243A]">View as Owner (Admin)</option>
            <option value="Manager" className="text-[#18243A]">View as Showroom Manager</option>
            <option value="Stylist" className="text-[#18243A]">View as Stylist / Staff</option>
            <option value="Quality Staff" className="text-[#18243A]">View as Cleaning / QC</option>
          </select>
          <button
            onClick={logout}
            className="w-full mt-2 flex items-center justify-center gap-2 h-8 rounded-lg bg-white/5 border border-white/10 text-[11px] font-semibold text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-md border-b border-[#E5DEC9] px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 flex-1 max-w-xl">
            <button
              className="lg:hidden p-2 rounded-xl hover:bg-[#ECE6DA] text-[#18243A] cursor-pointer"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Global Search */}
            <div className="relative flex-1 hidden sm:block">
              <Search className="h-4 w-4 text-[#8E8A80] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                placeholder="Search garments, IDs (GJ5-BRL-001) or categories..."
                className="w-full h-9.5 rounded-xl border border-[#E5DEC9] bg-[#FBF9F5] pl-10 pr-4 text-sm text-[#18243A] placeholder:text-[#8E8A80] focus:outline-none focus:bg-white focus:border-[#C6A16B] transition-colors"
              />
              {searchFocused && quickResults.length > 0 && (
                <div className="absolute left-0 right-0 top-11 rounded-2xl border border-[#E5DEC9] bg-white shadow-xl p-2 z-50">
                  {quickResults.map((g) => (
                    <button
                      key={g.id}
                      onMouseDown={() => {
                        openGarment(g.id);
                        setGlobalQuery('');
                      }}
                      className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-[#F7F4EE] text-left transition-colors cursor-pointer"
                    >
                      <img
                        src={g.photos[0]}
                        alt={g.name}
                        className="h-10 w-8 rounded-md object-cover object-top"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[#18243A] truncate">{g.name}</p>
                        <p className="text-[11px] text-[#6B675E] font-mono">{g.id} · {g.category}</p>
                      </div>
                      <span className="text-[11px] font-semibold text-[#A6824E]">{g.status}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Scan QR Quick CTA */}
            <button
              onClick={() => setQuickScanOpen(true)}
              className="inline-flex items-center gap-2 h-9.5 px-3.5 rounded-xl bg-[#18243A] text-white text-xs font-semibold hover:bg-[#223250] transition-all cursor-pointer shadow-xs border border-[#C6A16B]/40"
            >
              <QrCode className="h-4 w-4 text-[#C6A16B]" />
              <span className="hidden sm:inline">Scan QR</span>
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((o) => !o)}
                className="relative h-9.5 w-9.5 rounded-xl border border-[#E5DEC9] bg-white hover:bg-[#F7F4EE] flex items-center justify-center text-[#18243A] cursor-pointer transition-colors"
                aria-label="Notifications"
              >
                <Bell className="h-4.5 w-4.5" />
                {overdueCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {overdueCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
                  <div className="absolute right-0 top-12 w-80 sm:w-96 rounded-2xl border border-[#E5DEC9] bg-white shadow-2xl z-50 overflow-hidden">
                    <div className="px-4 py-3 bg-[#FBF9F5] border-b border-[#EFEAE0] flex items-center justify-between">
                      <p className="text-sm font-semibold text-[#18243A]">Showroom Alerts</p>
                      <span className="text-[11px] font-medium text-[#A6824E]">Live Feed</span>
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-[#F0EBE1]">
                      {overdueCount > 0 && (
                        <button
                          onClick={() => {
                            navigate('returns');
                            setNotifOpen(false);
                          }}
                          className="w-full p-3.5 text-left bg-rose-50/70 hover:bg-rose-50 flex gap-3 cursor-pointer"
                        >
                          <AlertCircle className="h-4.5 w-4.5 text-rose-600 shrink-0 mt-0.5" />
                          <div>
                            <p className="text-xs font-semibold text-rose-900">
                              {overdueCount} Overdue Garment Return{overdueCount > 1 ? 's' : ''}
                            </p>
                            <p className="text-[11px] text-rose-700 mt-0.5">
                              Tap to inspect and send return reminder.
                            </p>
                          </div>
                        </button>
                      )}
                      {activityLogs.slice(0, 5).map((act) => (
                        <div key={act.id} className="p-3.5 flex gap-3 hover:bg-[#FBF9F5]">
                          <Clock className="h-4 w-4 text-[#C6A16B] shrink-0 mt-0.5" />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-[#18243A]">{act.title}</p>
                            <p className="text-[11px] text-[#6B675E] mt-0.5 line-clamp-2">
                              {act.description}
                            </p>
                            <p className="text-[10px] text-[#8E8A80] mt-1">
                              {formatRelativeTime(act.timestamp)} · {act.actor}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>

        {/* Subtle Footer */}
        <footer className="px-6 py-4 text-center text-[11px] text-[#8E8A80] border-t border-[#EAE2D3]/70 no-print">
          <span className="font-semibold text-[#18243A]">{settings.businessName}</span> · {settings.city} · Prototype demo data persisted locally & ready for Laravel REST API + MySQL integration
        </footer>
      </div>

      {/* Global Quick QR Scan Modal */}
      <QuickScanModal />
    </div>
  );
};
