import React, { useState } from 'react';
import { Crown, ShieldCheck, Scissors, Sparkles, LayoutGrid, LogIn, Store, MapPin } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { Card, Input, Label } from '@/components/ui/primitives';
import { cn } from '@/lib/utils';
import type { UserRole } from '@/types';

const ROLE_ICON: Record<UserRole, React.ComponentType<{ className?: string }>> = {
  Owner: Crown,
  Manager: ShieldCheck,
  Stylist: Scissors,
  'Quality Staff': Sparkles,
};

const ROLE_BLURB: Record<UserRole, string> = {
  Owner: 'Full access — inventory, bookings, payments, reports & settings.',
  Manager: 'Manage bookings, customers, issue/return & cleaning workflow.',
  Stylist: 'Handle inventory, bookings & customer handovers.',
  'Quality Staff': 'Cleaning, repairs & quality checks for returned garments.',
};

export const LoginPage: React.FC = () => {
  const { settings, staffUsers, updateSettings, login } = useStore();
  const [shopName, setShopName] = useState(settings.businessName);
  const [location, setLocation] = useState(settings.city);
  const activeStaff = staffUsers.filter((u) => u.active);

  const handleLogin = (staffId: string) => {
    const trimmedName = shopName.trim();
    const trimmedLocation = location.trim();
    const patch: Partial<typeof settings> = {};
    if (trimmedName && trimmedName !== settings.businessName) patch.businessName = trimmedName;
    if (trimmedLocation && trimmedLocation !== settings.city) patch.city = trimmedLocation;
    if (Object.keys(patch).length) updateSettings(patch);
    login(staffId);
  };

  return (
    <div className="min-h-screen bg-[#F7F4EE] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-3xl">
        <div className="flex flex-col items-center text-center mb-8">
          <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-[#DFC59A] via-[#C6A16B] to-[#9B7541] flex items-center justify-center shadow-lg mb-4">
            <LayoutGrid className="h-8 w-8 text-[#101929]" />
          </div>
          <h1 className="font-display text-3xl font-bold tracking-[0.06em] text-[#18243A]">
            Clothing Rental Management
          </h1>
          <p className="text-xs uppercase tracking-[0.2em] text-[#A6824E] font-semibold mt-1">
            Inventory · Bookings · QR Hang-Tags · Cleaning · Reports
          </p>
        </div>

        <Card className="p-6 sm:p-8 space-y-6">
          {/* Shop name & location — this drives branding everywhere after login */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>
                <span className="inline-flex items-center gap-1.5">
                  <Store className="h-3.5 w-3.5" /> Your Shop / Business Name
                </span>
              </Label>
              <Input
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder="e.g. Royal Fashion Rentals"
              />
            </div>
            <div>
              <Label>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5" /> Location
                </span>
              </Label>
              <Input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Ahmedabad, Gujarat"
              />
            </div>
            <p className="text-[11px] text-[#8E8A80] sm:col-span-2">
              These replace the demo branding everywhere in the app (sidebar, receipts, QR tags,
              reports) once you sign in. You can change them later from Settings.
            </p>
          </div>

          <div>
            <h2 className="font-display text-xl font-semibold text-[#18243A]">Staff Sign In</h2>
            <p className="text-sm text-[#6B675E] mt-1">
              This is a demo environment — select your staff profile below to sign in instantly.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {activeStaff.map((staff) => {
              const Icon = ROLE_ICON[staff.role];
              return (
                <button
                  key={staff.id}
                  onClick={() => handleLogin(staff.id)}
                  className={cn(
                    'group flex items-start gap-3.5 p-4 rounded-2xl border border-[#E5DEC9] bg-[#FBF9F5] text-left',
                    'hover:border-[#C6A16B] hover:bg-white hover:shadow-md transition-all cursor-pointer'
                  )}
                >
                  <div className="h-11 w-11 shrink-0 rounded-xl bg-[#18243A] text-[#DFC59A] flex items-center justify-center group-hover:bg-[#C6A16B] group-hover:text-[#18243A] transition-colors">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#18243A] truncate">{staff.name}</p>
                      <LogIn className="h-3.5 w-3.5 text-[#C6A16B] opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                    </div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A6824E] mt-0.5">
                      {staff.role}
                    </p>
                    <p className="text-[11px] text-[#6B675E] mt-1.5 leading-relaxed">
                      {ROLE_BLURB[staff.role]}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </Card>

        <p className="text-center text-[11px] text-[#8E8A80] mt-6">
          Prototype demo — no password required. Click any profile to continue.
        </p>
      </div>
    </div>
  );
};
