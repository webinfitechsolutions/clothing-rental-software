import React, { useMemo, useState } from 'react';
import {
  Download,
  IndianRupee,
  CalendarCheck,
  AlertTriangle,
  Sparkles,
  Award,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useStore } from '@/context/StoreContext';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  PageHeader,
  StatusBadge,
} from '@/components/ui/primitives';
import { addDaysISO, exportToCSV, formatDate, formatINR, getBookingBalance, todayISO } from '@/lib/utils';

export const ReportsPage: React.FC = () => {
  const { bookings, garments, customers, payments, cleaningRecords } = useStore();
  const [dateFrom, setDateFrom] = useState(addDaysISO(todayISO(), -90));
  const [dateTo, setDateTo] = useState(addDaysISO(todayISO(), 30));

  const filteredBookings = useMemo(
    () =>
      bookings.filter((b) => b.createdAt >= dateFrom && b.createdAt <= dateTo),
    [bookings, dateFrom, dateTo]
  );

  const totalBookings = filteredBookings.length;
  const totalRevenue = payments
    .filter((p) => p.type !== 'Refund')
    .reduce((s, p) => s + p.amount, 0);
  const outstandingTotal = bookings
    .filter((b) => b.status !== 'Cancelled')
    .reduce((s, b) => s + getBookingBalance(b), 0);
  const cleaningCost = cleaningRecords.reduce((s, r) => s + r.cost, 0);
  const overdueBookings = bookings.filter((b) => b.status === 'Overdue');

  const mostRented = useMemo(
    () =>
      [...garments]
        .sort((a, b) => b.totalRentals - a.totalRentals)
        .slice(0, 6)
        .map((g) => ({
          name: g.name.length > 18 ? g.name.slice(0, 17) + '…' : g.name,
          rentals: g.totalRentals,
          revenue: g.totalRentals * g.rentalPrice,
        })),
    [garments]
  );

  const monthlyRevenue = [
    { month: 'Jul', revenue: 64500, cleaning: 3800 },
    { month: 'Aug', revenue: 78200, cleaning: 4400 },
    { month: 'Sep', revenue: 91800, cleaning: 5200 },
    { month: 'Oct', revenue: 138400, cleaning: 7900 },
    { month: 'Nov', revenue: 162900, cleaning: 8600 },
    { month: 'Dec', revenue: 148000 + Math.round(totalRevenue * 0.25), cleaning: cleaningCost },
  ];

  const availVsRented = [
    { name: 'Available', value: garments.filter((g) => g.status === 'Available').length, color: '#059669' },
    { name: 'Rented', value: garments.filter((g) => g.status === 'Rented').length, color: '#18243A' },
    { name: 'Booked', value: garments.filter((g) => g.status === 'Booked').length, color: '#0284C7' },
    { name: 'Cleaning / Repair', value: garments.filter((g) => ['Under Cleaning', 'Under Repair', 'Quality Check'].includes(g.status)).length, color: '#C6A16B' },
  ].filter((d) => d.value > 0);

  const handleExportCSV = () => {
    exportToCSV(
      `gj5-fashion-bookings-report-${todayISO()}.csv`,
      filteredBookings.map((b) => ({
        BookingID: b.id,
        Customer: customers.find((c) => c.id === b.customerId)?.name || '',
        GarmentID: b.garmentId,
        Garment: garments.find((g) => g.id === b.garmentId)?.name || '',
        EventDate: b.eventDate,
        Status: b.status,
        RentalAmount: b.rentalAmount,
        Paid: b.advancePaid + b.balancePaid,
        OutstandingBalance: getBookingBalance(b),
      }))
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Business Intelligence"
        title="Reports & Analytics"
        description="Track rental revenue, outstanding balances, most popular silhouettes, maintenance spend, and overdue outfits."
        actions={
          <Button variant="gold" onClick={handleExportCSV}>
            <Download className="h-4 w-4" /> Export CSV Report
          </Button>
        }
      />

      {/* Date Filter Bar */}
      <Card className="p-4 flex flex-wrap items-center gap-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#6B675E]">
          Date Range:
        </span>
        <Input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          className="w-40"
        />
        <span className="text-xs text-[#8E8A80]">to</span>
        <Input
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          className="w-40"
        />
      </Card>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-[#6B675E] font-semibold">Total Bookings</span>
            <CalendarCheck className="h-4.5 w-4.5 text-[#18243A]" />
          </div>
          <p className="font-display text-4xl font-bold text-[#18243A] mt-2">{totalBookings}</p>
        </Card>
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-[#6B675E] font-semibold">Collected Revenue</span>
            <IndianRupee className="h-4.5 w-4.5 text-emerald-600" />
          </div>
          <p className="font-display text-4xl font-bold text-emerald-700 mt-2">{formatINR(totalRevenue)}</p>
        </Card>
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-[#6B675E] font-semibold">Outstanding Payments</span>
            <AlertTriangle className="h-4.5 w-4.5 text-rose-600" />
          </div>
          <p className="font-display text-4xl font-bold text-rose-700 mt-2">{formatINR(outstandingTotal)}</p>
        </Card>
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-[#6B675E] font-semibold">Cleaning & Repair Cost</span>
            <Sparkles className="h-4.5 w-4.5 text-[#C6A16B]" />
          </div>
          <p className="font-display text-4xl font-bold text-[#A6824E] mt-2">{formatINR(cleaningCost)}</p>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Monthly Rental Revenue vs. Care Costs</CardTitle>
          </CardHeader>
          <CardContent className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyRevenue}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#6B675E' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#6B675E' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
                <Tooltip formatter={(v: number) => formatINR(v)} />
                <Bar dataKey="revenue" name="Revenue" fill="#18243A" radius={[8, 8, 0, 0]} />
                <Bar dataKey="cleaning" name="Care Cost" fill="#C6A16B" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Available vs. Rented Garments</CardTitle>
          </CardHeader>
          <CardContent className="h-[280px] flex flex-col items-center justify-center">
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={availVsRented} dataKey="value" innerRadius={52} outerRadius={82} paddingAngle={3}>
                  {availVsRented.map((e) => (
                    <Cell key={e.name} fill={e.color} stroke="none" />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap justify-center gap-3 mt-2 text-xs">
              {availVsRented.map((e) => (
                <span key={e.name} className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: e.color }} />
                  {e.name} ({e.value})
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Most Rented + Overdue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Award className="h-4.5 w-4.5 text-[#C6A16B]" /> Most Rented Garments
            </CardTitle>
          </CardHeader>
          <CardContent className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={mostRented} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#6B675E' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 11, fill: '#18243A' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="rentals" name="Times Rented" fill="#C6A16B" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-rose-700">
              <AlertTriangle className="h-4.5 w-4.5" /> Overdue Garments ({overdueBookings.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {overdueBookings.length === 0 ? (
              <p className="text-xs text-emerald-700 py-6 text-center font-medium">
                Zero overdue garments! Every outfit is on schedule.
              </p>
            ) : (
              overdueBookings.map((b) => (
                <div key={b.id} className="p-3 rounded-xl border border-rose-200 bg-rose-50/70 text-xs">
                  <div className="flex justify-between items-center">
                    <strong className="text-[#18243A]">{garments.find((g) => g.id === b.garmentId)?.name}</strong>
                    <StatusBadge status={b.status} />
                  </div>
                  <p className="text-[#6B675E] mt-1">
                    {customers.find((c) => c.id === b.customerId)?.name} · Due {formatDate(b.expectedReturnDate)}
                  </p>
                  <p className="font-semibold text-rose-700 mt-1">
                    Pending: {formatINR(getBookingBalance(b))}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Outstanding Payments Table */}
      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle>Outstanding Customer Balances</CardTitle>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-y border-[#EFEAE0] bg-[#FBF9F5] text-[10px] uppercase tracking-wider text-[#6B675E]">
                <th className="py-2.5 px-5 text-left">Booking</th>
                <th className="py-2.5 px-3 text-left">Customer</th>
                <th className="py-2.5 px-3 text-left">Status</th>
                <th className="py-2.5 px-3 text-right">Paid</th>
                <th className="py-2.5 px-5 text-right">Balance Due</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2EDE3]">
              {bookings
                .filter((b) => b.status !== 'Cancelled' && getBookingBalance(b) > 0)
                .map((b) => (
                  <tr key={b.id}>
                    <td className="py-2.5 px-5 font-mono font-bold text-[#A6824E]">{b.id}</td>
                    <td className="py-2.5 px-3 font-medium text-[#18243A]">
                      {customers.find((c) => c.id === b.customerId)?.name}
                    </td>
                    <td className="py-2.5 px-3"><StatusBadge status={b.status} /></td>
                    <td className="py-2.5 px-3 text-right text-emerald-700 font-medium">
                      {formatINR(b.advancePaid + b.balancePaid)}
                    </td>
                    <td className="py-2.5 px-5 text-right text-rose-700 font-bold">
                      {formatINR(getBookingBalance(b))}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
