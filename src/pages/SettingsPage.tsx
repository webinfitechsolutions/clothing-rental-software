import React, { useState } from 'react';
import {
  Save,
  RotateCcw,
  UserPlus,
  Building2,
  ShieldCheck,
  Receipt,
  Sliders,
} from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Modal,
  PageHeader,
  Select,
  Textarea,
  ConfirmDialog,
  Badge,
} from '@/components/ui/primitives';
import type { UserRole } from '@/types';

export const SettingsPage: React.FC = () => {
  const { settings, staffUsers, updateSettings, addStaffUser, toggleStaffActive, resetDemoData } =
    useStore();

  const [tab, setTab] = useState<'business' | 'policies' | 'users' | 'receipt'>('business');
  const [form, setForm] = useState(settings);
  const [addStaffOpen, setAddStaffOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  const [newStaff, setNewStaff] = useState({
    name: '',
    email: '',
    mobile: '+91 ',
    role: 'Stylist' as UserRole,
    active: true,
  });

  const handleSave = () => {
    updateSettings(form);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Showroom Configuration"
        title="Settings"
        description={`Configure ${settings.businessName} branding, rental tariff rules, deposit policies, staff roles, and printable receipt preferences.`}
        actions={
          <>
            <Button variant="outline" onClick={() => setResetOpen(true)}>
              <RotateCcw className="h-4 w-4" /> Reset Demo Data
            </Button>
            <Button variant="gold" onClick={handleSave}>
              <Save className="h-4 w-4" /> Save Settings
            </Button>
          </>
        }
      />

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'business', label: 'Business & Branding', icon: Building2 },
          { id: 'policies', label: 'Rental Policies', icon: Sliders },
          { id: 'users', label: 'Staff & Roles', icon: ShieldCheck },
          { id: 'receipt', label: 'Receipt Settings', icon: Receipt },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-all ${
                tab === t.id
                  ? 'bg-[#18243A] text-[#DFC59A] border-[#18243A]'
                  : 'bg-white text-[#5A5A60] border-[#E5DEC9] hover:border-[#C6A16B]'
              }`}
            >
              <Icon className="h-4 w-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'business' && (
        <Card className="p-6 space-y-5 max-w-3xl">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Business Name</Label>
              <Input
                value={form.businessName}
                onChange={(e) => setForm({ ...form, businessName: e.target.value })}
              />
            </div>
            <div>
              <Label>Tagline</Label>
              <Input
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <Label>Showroom Address</Label>
              <Input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>
            <div>
              <Label>City / State / PIN</Label>
              <Input
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              />
            </div>
            <div>
              <Label>GST Number</Label>
              <Input
                value={form.gstNumber}
                onChange={(e) => setForm({ ...form, gstNumber: e.target.value })}
              />
            </div>
            <div>
              <Label>Phone / WhatsApp</Label>
              <Input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div>
              <Label>Email</Label>
              <Input
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
          </div>

          <div className="rounded-2xl bg-[#18243A] p-5 text-white flex items-center gap-4">
            <div>
              <p className="font-display text-2xl font-bold tracking-[0.1em] text-[#C6A16B]">
                {form.businessName}
              </p>
              <p className="text-xs text-white/70">{form.tagline} · {form.city}</p>
            </div>
          </div>
        </Card>
      )}

      {tab === 'policies' && (
        <Card className="p-6 space-y-4 max-w-3xl">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Default Advance Payment (%)</Label>
              <Input
                type="number"
                value={form.defaultDepositPercent}
                onChange={(e) => setForm({ ...form, defaultDepositPercent: Number(e.target.value) })}
              />
            </div>
            <div>
              <Label>Minimum Security Deposit (₹)</Label>
              <Input
                type="number"
                value={form.defaultDepositMin}
                onChange={(e) => setForm({ ...form, defaultDepositMin: Number(e.target.value) })}
              />
            </div>
            <div>
              <Label>Late Return Fee (₹ / day)</Label>
              <Input
                type="number"
                value={form.lateFeePerDay}
                onChange={(e) => setForm({ ...form, lateFeePerDay: Number(e.target.value) })}
              />
            </div>
            <div>
              <Label>Standard Rental Duration (Days)</Label>
              <Input
                type="number"
                value={form.rentalDurationDays}
                onChange={(e) => setForm({ ...form, rentalDurationDays: Number(e.target.value) })}
              />
            </div>
            <div className="sm:col-span-2">
              <Label>Cancellation Policy</Label>
              <Textarea
                value={form.cancellationPolicy}
                onChange={(e) => setForm({ ...form, cancellationPolicy: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <Label>Standard Garment Care & Rental Terms</Label>
              <Textarea
                value={form.rentalTerms}
                onChange={(e) => setForm({ ...form, rentalTerms: e.target.value })}
              />
            </div>
          </div>
        </Card>
      )}

      {tab === 'users' && (
        <Card className="overflow-hidden">
          <CardHeader>
            <div>
              <CardTitle>Staff & Role Permissions</CardTitle>
              <p className="text-xs text-[#6B675E] mt-0.5">
                Purchase prices are visible only to Owner & Manager roles.
              </p>
            </div>
            <Button size="sm" onClick={() => setAddStaffOpen(true)}>
              <UserPlus className="h-4 w-4" /> Add Staff
            </Button>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-y border-[#EFEAE0] bg-[#FBF9F5] text-[10px] uppercase tracking-wider text-[#6B675E]">
                  <th className="py-3 px-5 text-left">Staff Member</th>
                  <th className="py-3 px-3 text-left">Contact</th>
                  <th className="py-3 px-3 text-left">Role</th>
                  <th className="py-3 px-5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EDE3]">
                {staffUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 px-5 font-semibold text-[#18243A]">{u.name}</td>
                    <td className="py-3 px-3 text-[#6B675E]">
                      {u.email} · {u.mobile}
                    </td>
                    <td className="py-3 px-3">
                      <Badge className="bg-[#18243A]/10 text-[#18243A] border-[#18243A]/20">
                        {u.role}
                      </Badge>
                    </td>
                    <td className="py-3 px-5 text-right">
                      <Button
                        variant={u.active ? 'subtle' : 'outline'}
                        size="sm"
                        onClick={() => toggleStaffActive(u.id)}
                      >
                        {u.active ? 'Active' : 'Suspended'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'receipt' && (
        <Card className="p-6 space-y-4 max-w-3xl">
          <div>
            <Label>Receipt Footer Greeting</Label>
            <Textarea
              value={form.receiptFooter}
              onChange={(e) => setForm({ ...form, receiptFooter: e.target.value })}
            />
          </div>
          <div className="rounded-2xl border-2 border-dashed border-[#C6A16B] bg-[#FBF9F5] p-6 text-center">
            <p className="font-display text-2xl font-bold tracking-[0.16em] text-[#18243A]">
              {form.businessName}
            </p>
            <p className="text-xs text-[#6B675E] mt-1">{form.address}, {form.city}</p>
            <p className="text-xs text-[#A6824E] font-medium mt-4">{form.receiptFooter}</p>
          </div>
        </Card>
      )}

      <Modal
        open={addStaffOpen}
        onOpenChange={setAddStaffOpen}
        title="Add Showroom Staff Member"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setAddStaffOpen(false)}>Cancel</Button>
            <Button
              variant="gold"
              onClick={() => {
                if (!newStaff.name.trim()) return;
                addStaffUser(newStaff);
                setAddStaffOpen(false);
                setNewStaff({ name: '', email: '', mobile: '+91 ', role: 'Stylist', active: true });
              }}
            >
              Add Staff
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <Label required>Name</Label>
            <Input
              value={newStaff.name}
              onChange={(e) => setNewStaff({ ...newStaff, name: e.target.value })}
              placeholder="e.g. Dhara Solanki"
            />
          </div>
          <div>
            <Label>Email</Label>
            <Input
              value={newStaff.email}
              onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })}
              placeholder="dhara@gj5fashion.in"
            />
          </div>
          <div>
            <Label>Mobile</Label>
            <Input
              value={newStaff.mobile}
              onChange={(e) => setNewStaff({ ...newStaff, mobile: e.target.value })}
            />
          </div>
          <div>
            <Label>Role</Label>
            <Select
              value={newStaff.role}
              onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value as UserRole })}
            >
              <option value="Owner">Owner</option>
              <option value="Manager">Manager</option>
              <option value="Stylist">Stylist</option>
              <option value="Quality Staff">Quality Staff</option>
            </Select>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="Reset All Demo Data?"
        description="This clears local storage edits and restores the initial 16 garments, 8 customers, 10 bookings, and showroom settings."
        confirmLabel="Reset Defaults"
        destructive
        onConfirm={resetDemoData}
      />
    </div>
  );
};
