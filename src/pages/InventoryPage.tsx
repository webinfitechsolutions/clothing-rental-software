import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  LayoutGrid,
  List,
  QrCode,
  Edit3,
  Archive,
  Trash2,
  Eye,
  Upload,
  RotateCcw,
} from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import {
  Button,
  Card,
  Input,
  Label,
  Modal,
  PageHeader,
  Select,
  StatusBadge,
  ConditionBadge,
  Textarea,
  ConfirmDialog,
  EmptyState,
} from '@/components/ui/primitives';
import {
  GARMENT_CATEGORIES,
  type AvailabilityStatus,
  type Garment,
  type GarmentCategory,
  type GarmentCondition,
} from '@/types';
import { formatINR } from '@/lib/utils';

const CONDITIONS: GarmentCondition[] = ['Mint', 'Excellent', 'Good', 'Fair', 'Needs Repair'];
const STATUSES: AvailabilityStatus[] = [
  'Available',
  'Booked',
  'Rented',
  'Under Cleaning',
  'Under Repair',
  'Quality Check',
  'Archived',
];

interface GarmentFormState {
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
  purchasePrice: number;
  condition: GarmentCondition;
  status: AvailabilityStatus;
  rackLocation: string;
  notes: string;
}

const DEFAULT_FORM: GarmentFormState = {
  name: '',
  category: 'Bridal Wear',
  subcategory: '',
  brand: '',
  size: 'M (Adjustable)',
  color: 'Maroon',
  description: '',
  photos: [],
  rentalPrice: 5000,
  securityDeposit: 4000,
  purchasePrice: 30000,
  condition: 'Mint',
  status: 'Available',
  rackLocation: '',
  notes: '',
};

export const InventoryPage: React.FC = () => {
  const {
    garments,
    settings,
    addGarment,
    updateGarment,
    archiveGarment,
    deleteGarment,
    openGarment,
    navigate,
  } = useStore();

  const [view, setView] = useState<'grid' | 'table'>('grid');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [sizeFilter, setSizeFilter] = useState('All');
  const [colorFilter, setColorFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All Active');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Garment | null>(null);
  const [form, setForm] = useState<GarmentFormState>(DEFAULT_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [deleteTarget, setDeleteTarget] = useState<Garment | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<Garment | null>(null);

  const isAdmin = settings.currentRole === 'Owner' || settings.currentRole === 'Manager';

  const uniqueColors = useMemo(
    () => Array.from(new Set(garments.map((g) => g.color))).sort(),
    [garments]
  );
  const uniqueSizes = useMemo(
    () => Array.from(new Set(garments.map((g) => g.size))).sort(),
    [garments]
  );

  const filtered = useMemo(() => {
    return garments.filter((g) => {
      if (statusFilter === 'All Active' && g.status === 'Archived') return false;
      if (statusFilter !== 'All Active' && statusFilter !== 'All' && g.status !== statusFilter)
        return false;
      if (categoryFilter !== 'All' && g.category !== categoryFilter) return false;
      if (sizeFilter !== 'All' && g.size !== sizeFilter) return false;
      if (colorFilter !== 'All' && g.color !== colorFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (
          !g.name.toLowerCase().includes(q) &&
          !g.id.toLowerCase().includes(q) &&
          !g.brand.toLowerCase().includes(q) &&
          !g.qrToken.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [garments, search, categoryFilter, sizeFilter, colorFilter, statusFilter]);

  const openAdd = () => {
    setEditing(null);
    setForm(DEFAULT_FORM);
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (g: Garment) => {
    setEditing(g);
    setForm({
      name: g.name,
      category: g.category,
      subcategory: g.subcategory,
      brand: g.brand,
      size: g.size,
      color: g.color,
      description: g.description,
      photos: g.photos,
      rentalPrice: g.rentalPrice,
      securityDeposit: g.securityDeposit,
      purchasePrice: g.purchasePrice,
      condition: g.condition,
      status: g.status,
      rackLocation: g.rackLocation || '',
      notes: g.notes || '',
    });
    setErrors({});
    setModalOpen(true);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setForm((prev) => ({ ...prev, photos: [...prev.photos, reader.result as string] }));
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = 'Garment name is required';
    if (!form.size.trim()) errs.size = 'Size is required';
    if (!form.color.trim()) errs.color = 'Color is required';
    if (form.rentalPrice <= 0) errs.rentalPrice = 'Enter a valid rental price';
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }

    const photos =
      form.photos.length > 0
        ? form.photos
        : ['/images/garments/royal-maroon-bridal-lehenga.jpg'];

    if (editing) {
      updateGarment(editing.id, { ...form, photos });
    } else {
      addGarment({ ...form, photos });
    }
    setModalOpen(false);
  };

  const resetFilters = () => {
    setSearch('');
    setCategoryFilter('All');
    setSizeFilter('All');
    setColorFilter('All');
    setStatusFilter('All Active');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Catalog & QR Identity"
        title="Garment Inventory"
        description={`Every physical piece carries its own unique Garment ID and secure QR hang-tag. Showing ${filtered.length} of ${garments.length} garments.`}
        actions={
          <>
            <Button variant="outline" onClick={() => navigate('qr-tags')}>
              <QrCode className="h-4 w-4 text-[#A6824E]" /> Bulk QR Tags
            </Button>
            <Button onClick={openAdd}>
              <Plus className="h-4 w-4" /> Add Garment
            </Button>
          </>
        }
      />

      {/* Search & Filters Bar */}
      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          <div className="relative lg:col-span-4">
            <Search className="h-4 w-4 text-[#8E8A80] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, ID or QR token..."
              className="pl-10"
            />
          </div>
          <div className="lg:col-span-2">
            <Select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
              <option value="All">All Categories</option>
              {GARMENT_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
          </div>
          <div className="lg:col-span-2">
            <Select value={sizeFilter} onChange={(e) => setSizeFilter(e.target.value)}>
              <option value="All">All Sizes</option>
              {uniqueSizes.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </Select>
          </div>
          <div className="lg:col-span-2">
            <Select value={colorFilter} onChange={(e) => setColorFilter(e.target.value)}>
              <option value="All">All Colors</option>
              {uniqueColors.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
          </div>
          <div className="lg:col-span-2 flex gap-2">
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="All Active">All Active</option>
              <option value="All">Include Archived</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </Select>
          </div>
        </div>

        <div className="flex items-center justify-between mt-3 pt-3 border-t border-[#F0EBE1]">
          <button
            onClick={resetFilters}
            className="text-xs font-medium text-[#6B675E] hover:text-[#18243A] inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Filters
          </button>

          <div className="inline-flex rounded-xl border border-[#E5DEC9] bg-[#FBF9F5] p-0.5">
            <button
              onClick={() => setView('grid')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                view === 'grid' ? 'bg-[#18243A] text-white' : 'text-[#6B675E]'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" /> Gallery
            </button>
            <button
              onClick={() => setView('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                view === 'table' ? 'bg-[#18243A] text-white' : 'text-[#6B675E]'
              }`}
            >
              <List className="h-3.5 w-3.5" /> Table
            </button>
          </div>
        </div>
      </Card>

      {/* Catalog Display */}
      {filtered.length === 0 ? (
        <EmptyState
          title="No garments match your filters"
          description="Try clearing your search term or switching category and availability filters."
          action={
            <Button variant="outline" onClick={resetFilters}>
              Clear All Filters
            </Button>
          }
        />
      ) : view === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filtered.map((g) => (
            <Card
              key={g.id}
              className="group overflow-hidden hover:border-[#C6A16B] hover:shadow-lg transition-all duration-300 flex flex-col"
            >
              <div
                onClick={() => openGarment(g.id)}
                className="relative aspect-[3/4] bg-[#F7F4EE] overflow-hidden cursor-pointer"
              >
                <img
                  src={g.photos[0]}
                  alt={g.name}
                  className="h-full w-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
                  <StatusBadge status={g.status} />
                  <span className="font-mono text-[10px] font-bold bg-[#18243A]/85 text-[#DFC59A] px-2 py-1 rounded-lg backdrop-blur-xs">
                    {g.id}
                  </span>
                </div>
                <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#101929]/70 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-center pb-3">
                  <span className="text-xs font-semibold text-white inline-flex items-center gap-1.5">
                    <Eye className="h-3.5 w-3.5" /> View Details & QR
                  </span>
                </div>
              </div>

              <div className="p-4 flex-1 flex flex-col">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#A6824E]">
                  {g.category}
                </p>
                <h3
                  onClick={() => openGarment(g.id)}
                  className="font-display text-[19px] font-semibold text-[#18243A] leading-snug mt-0.5 cursor-pointer hover:text-[#A6824E] transition-colors line-clamp-2 min-h-[2.6em]"
                >
                  {g.name}
                </h3>
                <p className="text-[11px] text-[#6B675E] mt-1">
                  Size {g.size} · {g.color}
                </p>

                <div className="mt-3 pt-3 border-t border-[#F0EBE1] flex items-end justify-between">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-[#8E8A80]">Rental Tariff</p>
                    <p className="text-base font-bold text-[#18243A]">{formatINR(g.rentalPrice)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] uppercase tracking-wider text-[#8E8A80]">Deposit</p>
                    <p className="text-xs font-semibold text-[#6B675E]">{formatINR(g.securityDeposit)}</p>
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-1.5 pt-2">
                  <Button
                    variant="subtle"
                    size="sm"
                    className="flex-1"
                    onClick={() => openGarment(g.id)}
                  >
                    <QrCode className="h-3.5 w-3.5" /> Open
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => openEdit(g)} title="Edit garment">
                    <Edit3 className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setArchiveTarget(g)}
                    title="Archive garment"
                  >
                    <Archive className="h-3.5 w-3.5 text-amber-700" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#EFEAE0] bg-[#FBF9F5] text-[10px] uppercase tracking-wider text-[#6B675E]">
                  <th className="py-3 px-4 text-left font-semibold">Garment</th>
                  <th className="py-3 px-3 text-left font-semibold">Category</th>
                  <th className="py-3 px-3 text-left font-semibold">Size / Color</th>
                  <th className="py-3 px-3 text-left font-semibold">Condition</th>
                  <th className="py-3 px-3 text-left font-semibold">Status</th>
                  <th className="py-3 px-3 text-right font-semibold">Rental</th>
                  {isAdmin && (
                    <th className="py-3 px-3 text-right font-semibold">Cost (Admin)</th>
                  )}
                  <th className="py-3 px-4 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EDE3]">
                {filtered.map((g) => (
                  <tr key={g.id} className="hover:bg-[#FBF9F5] transition-colors">
                    <td className="py-3 px-4">
                      <div
                        onClick={() => openGarment(g.id)}
                        className="flex items-center gap-3 cursor-pointer"
                      >
                        <img
                          src={g.photos[0]}
                          alt={g.name}
                          className="h-12 w-9 rounded-lg object-cover object-top border border-[#E7E0D3] shrink-0"
                        />
                        <div>
                          <p className="font-semibold text-[#18243A] text-xs">{g.name}</p>
                          <p className="font-mono text-[10px] text-[#8E8A80]">
                            {g.id} · {g.qrToken}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-xs text-[#4A4950]">{g.category}</td>
                    <td className="py-3 px-3 text-xs text-[#4A4950]">
                      <div>{g.size}</div>
                      <div className="text-[11px] text-[#8E8A80]">{g.color}</div>
                    </td>
                    <td className="py-3 px-3">
                      <ConditionBadge condition={g.condition} />
                    </td>
                    <td className="py-3 px-3">
                      <StatusBadge status={g.status} />
                    </td>
                    <td className="py-3 px-3 text-right text-xs font-semibold text-[#18243A] whitespace-nowrap">
                      {formatINR(g.rentalPrice)}
                      <div className="text-[10px] font-normal text-[#8E8A80]">
                        Dep {formatINR(g.securityDeposit)}
                      </div>
                    </td>
                    {isAdmin && (
                      <td className="py-3 px-3 text-right text-xs text-[#6B675E] whitespace-nowrap">
                        {formatINR(g.purchasePrice)}
                      </td>
                    )}
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <Button variant="ghost" size="icon" onClick={() => openGarment(g.id)}>
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => openEdit(g)}>
                        <Edit3 className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(g)}>
                        <Trash2 className="h-4 w-4 text-rose-600" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Add / Edit Garment Modal */}
      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editing ? `Edit ${editing.id}` : 'Add New Garment'}
        subtitle={
          editing
            ? 'Update garment specifications, pricing, or condition.'
            : 'A unique Garment ID and scannable QR token will be auto-generated upon saving.'
        }
        size="xl"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit}>
              {editing ? 'Save Changes' : 'Create Garment & Generate QR'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <Label required>Garment Name</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Royal Crimson Velvet Bridal Lehenga"
              />
              {errors.name && <p className="text-xs text-rose-600 mt-1">{errors.name}</p>}
            </div>

            <div>
              <Label required>Category</Label>
              <Select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as GarmentCategory })}
              >
                {GARMENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Subcategory</Label>
              <Input
                value={form.subcategory}
                onChange={(e) => setForm({ ...form, subcategory: e.target.value })}
                placeholder="e.g. Zardozi Velvet Lehenga"
              />
            </div>

            <div>
              <Label>Brand / Designer</Label>
              <Input
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                placeholder="e.g. Sabyasachi Inspired Atelier"
              />
            </div>
            <div>
              <Label>Rack / Vault Location</Label>
              <Input
                value={form.rackLocation}
                onChange={(e) => setForm({ ...form, rackLocation: e.target.value })}
                placeholder="e.g. Bridal Vault A-04"
              />
            </div>

            <div>
              <Label required>Size</Label>
              <Input
                value={form.size}
                onChange={(e) => setForm({ ...form, size: e.target.value })}
                placeholder="e.g. M (Adjustable 32–38)"
              />
              {errors.size && <p className="text-xs text-rose-600 mt-1">{errors.size}</p>}
            </div>
            <div>
              <Label required>Color</Label>
              <Input
                value={form.color}
                onChange={(e) => setForm({ ...form, color: e.target.value })}
                placeholder="e.g. Maroon, Ivory, Royal Blue"
              />
              {errors.color && <p className="text-xs text-rose-600 mt-1">{errors.color}</p>}
            </div>

            <div>
              <Label required>Rental Price (₹)</Label>
              <Input
                type="number"
                value={form.rentalPrice}
                onChange={(e) => setForm({ ...form, rentalPrice: Number(e.target.value) })}
              />
              {errors.rentalPrice && (
                <p className="text-xs text-rose-600 mt-1">{errors.rentalPrice}</p>
              )}
            </div>
            <div>
              <Label required>Security Deposit (₹)</Label>
              <Input
                type="number"
                value={form.securityDeposit}
                onChange={(e) => setForm({ ...form, securityDeposit: Number(e.target.value) })}
              />
            </div>

            {isAdmin && (
              <div>
                <Label>Purchase Price (₹ — Admin Only)</Label>
                <Input
                  type="number"
                  value={form.purchasePrice}
                  onChange={(e) => setForm({ ...form, purchasePrice: Number(e.target.value) })}
                />
              </div>
            )}
            <div>
              <Label>Current Condition</Label>
              <Select
                value={form.condition}
                onChange={(e) => setForm({ ...form, condition: e.target.value as GarmentCondition })}
              >
                {CONDITIONS.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Availability Status</Label>
              <Select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as AvailabilityStatus })}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </Select>
            </div>

            <div className="sm:col-span-2">
              <Label>Description</Label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Fabric, embroidery details, included dupattas/accessories..."
              />
            </div>

            {/* Photo Upload */}
            <div className="sm:col-span-2">
              <Label>Garment Photos</Label>
              <div className="flex flex-wrap gap-3 items-center">
                {form.photos.map((src, i) => (
                  <div key={i} className="relative h-24 w-20 rounded-xl overflow-hidden border border-[#E5DEC9]">
                    <img src={src} alt="preview" className="h-full w-full object-cover object-top" />
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          photos: prev.photos.filter((_, idx) => idx !== i),
                        }))
                      }
                      className="absolute top-1 right-1 h-5 w-5 rounded-full bg-black/70 text-white text-[10px] flex items-center justify-center cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                ))}
                <label className="h-24 w-32 rounded-xl border-2 border-dashed border-[#D5CCB9] hover:border-[#C6A16B] bg-[#FBF9F5] flex flex-col items-center justify-center cursor-pointer transition-colors">
                  <Upload className="h-5 w-5 text-[#A6824E]" />
                  <span className="text-[11px] font-medium text-[#6B675E] mt-1">Upload Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!archiveTarget}
        onOpenChange={(o) => !o && setArchiveTarget(null)}
        title="Archive Garment?"
        description={`Archiving "${archiveTarget?.name}" will remove it from active bookings and disable its QR hang-tag. You can restore it later from status filters.`}
        confirmLabel="Archive Garment"
        onConfirm={() => archiveTarget && archiveGarment(archiveTarget.id)}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Permanently Delete Garment?"
        description={`Are you sure you want to permanently remove "${deleteTarget?.name}" (${deleteTarget?.id})? This action cannot be undone.`}
        confirmLabel="Delete Permanently"
        destructive
        onConfirm={() => deleteTarget && deleteGarment(deleteTarget.id)}
      />
    </div>
  );
};
