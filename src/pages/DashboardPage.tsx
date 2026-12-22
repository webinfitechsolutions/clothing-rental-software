import React, { useMemo } from 'react';
import {
  Shirt,
  CheckCircle2,
  ShoppingBag,
  Sparkles,
  Wrench,
  CalendarClock,
  RotateCcw,
  IndianRupee,
  QrCode,
  Plus,
  CalendarPlus,
  ArrowRight,
  Clock,
  AlertTriangle,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { useStore } from '@/context/StoreContext';
import { Button, Card, CardContent, CardHeader, CardTitle, StatusBadge } from '@/components/ui/primitives';
import { formatINR, formatShortDate, formatRelativeTime, todayISO, daysBetween } from '@/lib/utils';

export const DashboardPage: React.FC = () => {
  const {
    garments,
    bookings,
    customers,
    payments,
    activityLogs,
    navigate,
    openGarment,
    setQuickScanOpen,
    settings,
  } = useStore();

  const stats = useMemo(() => {
    const activeGarments = garments.filter((g) => g.status !== 'Archived');
    const available = activeGarments.filter((g) => g.status === 'Available').length;
    const rented = activeGarments.filter((g) => g.status === 'Rented').length;
    const cleaning = activeGarments.filter(
      (g) => g.status === 'Under Cleaning' || g.status === 'Quality Check'
    ).length;
    const repair = activeGarments.filter((g) => g.status === 'Under Repair').length;
    const booked = activeGarments.filter((g) => g.status === 'Booked').length;
    const todayStr = todayISO();
    const todaysBookings = bookings.filter(
      (b) => b.createdAt === todayStr || b.eventDate === todayStr || b.pickupDate === todayStr
    ).length;
    const upcomingReturns = bookings.filter(
      (b) => (b.status === 'Issued' || b.status === 'Overdue') && b.expectedReturnDate
    ).length;
    const totalRevenue = payments
      .filter((p) => p.type !== 'Refund')
      .reduce((sum, p) => sum + p.amount, 0);

    return {
      total: activeGarments.length,
      available,
      rented,
      cleaning,
      repair,
      booked,
      todaysBookings,
      upcomingReturns,
      totalRevenue,
    };
  }, [garments, bookings, payments]);

  const inventoryChartData = [
    { name: 'Available', value: stats.available, color: '#059669' },
    { name: 'Rented Out', value: stats.rented, color: '#18243A' },
    { name: 'Reserved / Booked', value: stats.booked, color: '#0284C7' },
    { name: 'Cleaning / QC', value: stats.cleaning, color: '#C6A16B' },
    { name: 'Under Repair', value: stats.repair, color: '#E11D48' },
  ].filter((d) => d.value > 0);

  const revenueSeries = [
    { month: 'Jul', revenue: 64500 },
    { month: 'Aug', revenue: 78200 },
    { month: 'Sep', revenue: 91800 },
    { month: 'Oct', revenue: 138400 },
    { month: 'Nov', revenue: 162900 },
    { month: 'Dec', revenue: 148000 + Math.round(stats.totalRevenue * 0.25) },
  ];

  const upcomingReturnsList = useMemo(
    () =>
      bookings
        .filter((b) => b.status === 'Issued' || b.status === 'Overdue')
        .sort((a, b) => a.expectedReturnDate.localeCompare(b.expectedReturnDate))
        .slice(0, 5),
    [bookings]
  );

  const recentBookings = useMemo(() => bookings.slice(0, 5), [bookings]);

  const getCustomer = (id: string) => customers.find((c) => c.id === id);
  const getGarment = (id: string) => garments.find((g) => g.id === id);

  const kpis = [
    { label: 'Total Garments', value: stats.total, sub: 'Active catalog pieces', icon: Shirt, accent: 'bg-[#18243A] text-[#C6A16B]', onClick: () => navigate('inventory') },
    { label: 'Available Now', value: stats.available, sub: 'Ready for trial & booking', icon: CheckCircle2, accent: 'bg-emerald-50 text-emerald-700', onClick: () => navigate('inventory') },
    { label: 'Currently Rented', value: stats.rented, sub: 'Issued to customers', icon: ShoppingBag, accent: 'bg-sky-50 text-sky-700', onClick: () => navigate('returns') },
    { label: 'Under Cleaning', value: stats.cleaning, sub: 'Dry clean & QC queue', icon: Sparkles, accent: 'bg-amber-50 text-amber-700', onClick: () => navigate('cleaning') },
    { label: 'Under Repair', value: stats.repair, sub: 'Tailoring & zari care', icon: Wrench, accent: 'bg-rose-50 text-rose-700', onClick: () => navigate('cleaning') },
    { label: "Today's Activity", value: stats.todaysBookings, sub: 'Events, pickups & enquiries', icon: CalendarClock, accent: 'bg-indigo-50 text-indigo-700', onClick: () => navigate('bookings') },
    { label: 'Upcoming Returns', value: stats.upcomingReturns, sub: `${bookings.filter((b) => b.status === 'Overdue').length} overdue alert(s)`, icon: RotateCcw, accent: 'bg-orange-50 text-orange-700', onClick: () => navigate('returns') },
    { label: 'Rental Revenue', value: formatINR(stats.totalRevenue), sub: 'Collected ledger total', icon: IndianRupee, accent: 'bg-[#C6A16B]/18 text-[#8C6A36]', onClick: () => navigate('reports') },
  ];

  return (
    <div className="space-y-6">
      {/* Luxury Showroom Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-[#18243A] text-white p-6 sm:p-8 shadow-lg border border-[#C6A16B]/25">
        <div
          className="absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-15 blur-3xl pointer-events-none"
          style={{ background: 'radial-gradient(circle, #C6A16B 0%, transparent 70%)' }}
        />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#C6A16B]">
              Showroom Command Center • {settings.city}
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-semibold text-white mt-1.5 leading-tight">
              Welcome back to {settings.businessName}
            </h1>
            <p className="text-sm text-white/70 mt-2 max-w-xl">
              Track every lehenga, sherwani, saree and accessory by unique QR hang-tag — from showroom trial and booking through handover, return inspection, and dry cleaning.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Button variant="gold" onClick={() => setQuickScanOpen(true)}>
              <QrCode className="h-4 w-4" /> Scan Garment QR
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate('bookings')}
              className="bg-white/10 text-white border-white/25 hover:bg-white/20"
            >
              <CalendarPlus className="h-4 w-4" /> New Booking
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate('inventory')}
              className="bg-white/10 text-white border-white/25 hover:bg-white/20"
            >
              <Plus className="h-4 w-4" /> Add Garment
            </Button>
          </div>
        </div>
      </div>

      {/* 8 KPI Metrics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <button
              key={k.label}
              onClick={k.onClick}
              className="text-left group rounded-2xl border border-[#E7E0D3] bg-white p-4 sm:p-5 shadow-[0_2px_12px_-4px_rgba(24,36,58,0.06)] hover:border-[#C6A16B] hover:shadow-md transition-all cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B675E]">
                  {k.label}
                </span>
                <div className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${k.accent}`}>
                  <Icon className="h-4.5 w-4.5" />
                </div>
              </div>
              <p className="font-display text-3xl sm:text-4xl font-semibold text-[#18243A] mt-2 leading-none group-hover:text-[#A6824E] transition-colors">
                {k.value}
              </p>
              <p className="text-[11px] text-[#7A756A] mt-1.5">{k.sub}</p>
            </button>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7">
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-4.5 w-4.5 text-[#C6A16B]" /> Monthly Rental Revenue Trend
              </CardTitle>
              <p className="text-xs text-[#6B675E] mt-0.5">
                Wedding season performance (INR)
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('reports')}>
              Full Reports <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <CardContent className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueSeries} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="goldFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#C6A16B" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#C6A16B" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#6B675E' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#6B675E' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  formatter={(v: number) => [formatINR(v), 'Revenue']}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E5DEC9',
                    boxShadow: '0 8px 24px rgba(24,36,58,0.1)',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#18243A"
                  strokeWidth={2.5}
                  fill="url(#goldFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <div>
              <CardTitle>Inventory Status Mix</CardTitle>
              <p className="text-xs text-[#6B675E] mt-0.5">
                Live breakdown of {stats.total} active garments
              </p>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-4">
            <div className="h-[200px] w-[200px] shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={inventoryChartData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={56}
                    outerRadius={84}
                    paddingAngle={3}
                  >
                    {inventoryChartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number, name: string) => [`${value} pieces`, name]}
                    contentStyle={{ borderRadius: '10px', border: '1px solid #E5DEC9' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 w-full space-y-2.5">
              {inventoryChartData.map((item) => (
                <div key={item.name} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-3 w-3 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-xs font-medium text-[#4A4950]">{item.name}</span>
                  </div>
                  <span className="font-semibold text-[#18243A] text-xs">{item.value} pcs</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottom 3-panel Operational Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Recent Bookings */}
        <Card className="lg:col-span-7 overflow-hidden">
          <CardHeader>
            <div>
              <CardTitle>Recent Showroom Bookings</CardTitle>
              <p className="text-xs text-[#6B675E] mt-0.5">Latest reservations & status updates</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('bookings')}>
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-y border-[#EFEAE0] bg-[#FBF9F5] text-[10px] uppercase tracking-wider text-[#6B675E]">
                  <th className="py-2.5 px-5 text-left font-semibold">Garment & Customer</th>
                  <th className="py-2.5 px-3 text-left font-semibold">Event</th>
                  <th className="py-2.5 px-3 text-left font-semibold">Status</th>
                  <th className="py-2.5 px-5 text-right font-semibold">Tariff</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EDE3]">
                {recentBookings.map((b) => {
                  const g = getGarment(b.garmentId);
                  const c = getCustomer(b.customerId);
                  return (
                    <tr
                      key={b.id}
                      onClick={() => g && openGarment(g.id)}
                      className="hover:bg-[#FBF9F5] cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-5">
                        <div className="flex items-center gap-3">
                          {g && (
                            <img
                              src={g.photos[0]}
                              alt={g.name}
                              className="h-11 w-9 rounded-lg object-cover object-top border border-[#E7E0D3] shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="font-semibold text-[#18243A] text-xs truncate">
                              {g?.name || b.garmentId}
                            </p>
                            <p className="text-[11px] text-[#6B675E] truncate">
                              {c?.name || 'Guest'} · <span className="font-mono">{b.id}</span>
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs text-[#4A4950] whitespace-nowrap">
                        {formatShortDate(b.eventDate)}
                      </td>
                      <td className="py-3 px-3">
                        <StatusBadge status={b.status} />
                      </td>
                      <td className="py-3 px-5 text-right text-xs font-semibold text-[#18243A] whitespace-nowrap">
                        {formatINR(b.rentalAmount)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Return Reminders + Live Garment Activity */}
        <div className="lg:col-span-5 space-y-5">
          <Card>
            <CardHeader>
              <div>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600" /> Return Reminders
                </CardTitle>
                <p className="text-xs text-[#6B675E] mt-0.5">Active outfits due back at showroom</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => navigate('returns')}>
                Manage
              </Button>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {upcomingReturnsList.length === 0 ? (
                <p className="text-xs text-[#6B675E] py-4 text-center">All garments returned!</p>
              ) : (
                upcomingReturnsList.map((b) => {
                  const g = getGarment(b.garmentId);
                  const c = getCustomer(b.customerId);
                  const diff = daysBetween(todayISO(), b.expectedReturnDate);
                  const isOverdue = diff < 0 || b.status === 'Overdue';
                  return (
                    <div
                      key={b.id}
                      onClick={() => navigate('returns')}
                      className={`flex items-center justify-between gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                        isOverdue
                          ? 'border-rose-200 bg-rose-50/70 hover:bg-rose-50'
                          : 'border-[#EAE2D3] bg-[#FBF9F5] hover:border-[#C6A16B]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#18243A] truncate">
                          {g?.name || b.garmentId}
                        </p>
                        <p className="text-[11px] text-[#6B675E]">
                          {c?.name} · {c?.mobile}
                        </p>
                      </div>
                      <span
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0 ${
                          isOverdue
                            ? 'bg-rose-600 text-white'
                            : 'bg-[#18243A] text-[#DFC59A]'
                        }`}
                      >
                        {isOverdue ? `${Math.abs(diff)}d Overdue` : diff === 0 ? 'Due Today' : `In ${diff}d`}
                      </span>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#C6A16B]" /> Recent Garment Activity
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {activityLogs.slice(0, 4).map((act) => (
                <div key={act.id} className="flex gap-3 text-xs">
                  <span className="mt-1.5 h-2 w-2 rounded-full bg-[#C6A16B] shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-[#18243A]">{act.title}</p>
                    <p className="text-[#6B675E] text-[11px] line-clamp-1">{act.description}</p>
                    <p className="text-[10px] text-[#8E8A80] mt-0.5">
                      {formatRelativeTime(act.timestamp)} · {act.actor}
                    </p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
