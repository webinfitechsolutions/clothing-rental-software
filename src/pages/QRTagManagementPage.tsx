import React, { useMemo, useState } from 'react';
import {
  Printer,
  RefreshCw,
  ShieldCheck,
  ShieldOff,
  Search,
  CheckSquare,
  Square,
  ExternalLink,
  History,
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
} from '@/components/ui/primitives';
import { QRHangTag } from '@/components/qr/QRHangTag';
import { GARMENT_CATEGORIES, type Garment } from '@/types';
import { formatDate } from '@/lib/utils';

export const QRTagManagementPage: React.FC = () => {
  const {
    garments,
    recordQRPrint,
    regenerateQRToken,
    toggleQREnabled,
    openGarment,
  } = useStore();

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    garments.slice(0, 3).map((g) => g.id)
  );
  const [bulkPreviewOpen, setBulkPreviewOpen] = useState(false);
  const [singlePreview, setSinglePreview] = useState<Garment | null>(null);
  const [regenTarget, setRegenTarget] = useState<Garment | null>(null);
  const [regenReason, setRegenReason] = useState('Lost physical hang-tag');

  const filtered = useMemo(
    () =>
      garments.filter((g) => {
        if (g.status === 'Archived') return false;
        if (catFilter !== 'All' && g.category !== catFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          return (
            g.name.toLowerCase().includes(q) ||
            g.id.toLowerCase().includes(q) ||
            g.qrToken.toLowerCase().includes(q)
          );
        }
        return true;
      }),
    [garments, search, catFilter]
  );

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleAll = () => {
    if (selectedIds.length === filtered.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filtered.map((g) => g.id));
    }
  };

  const selectedGarments = garments.filter((g) => selectedIds.includes(g.id));

  const handleBulkPrint = () => {
    if (!selectedIds.length) return;
    recordQRPrint(selectedIds);
    window.print();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Security & Print Studio"
        title="QR Tag Management"
        description="Generate, bulk print, reprint damaged tags, or permanently revoke lost QR tokens so every showroom garment remains uniquely authenticated."
        actions={
          <>
            <Button
              variant="outline"
              disabled={!selectedIds.length}
              onClick={() => setBulkPreviewOpen(true)}
            >
              <Printer className="h-4 w-4 text-[#A6824E]" /> Print Selected ({selectedIds.length})
            </Button>
          </>
        }
      />

      {/* Stats Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 no-print">
        <Card className="p-4">
          <p className="text-[11px] uppercase tracking-wider text-[#6B675E] font-semibold">Active Tags</p>
          <p className="font-display text-3xl font-bold text-[#18243A] mt-1">
            {garments.filter((g) => g.qrEnabled && g.status !== 'Archived').length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] uppercase tracking-wider text-[#6B675E] font-semibold">Disabled Tags</p>
          <p className="font-display text-3xl font-bold text-rose-700 mt-1">
            {garments.filter((g) => !g.qrEnabled).length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] uppercase tracking-wider text-[#6B675E] font-semibold">Revoked / Replaced</p>
          <p className="font-display text-3xl font-bold text-amber-700 mt-1">
            {garments.reduce((s, g) => s + g.qrDisabledHistory.length, 0)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] uppercase tracking-wider text-[#6B675E] font-semibold">Total Tags Printed</p>
          <p className="font-display text-3xl font-bold text-[#A6824E] mt-1">
            {garments.reduce((s, g) => s + g.qrPrintCount, 0)}
          </p>
        </Card>
      </div>

      {/* Filters */}
      <Card className="p-4 no-print">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="flex flex-col sm:flex-row gap-3 flex-1">
            <div className="relative flex-1 max-w-md">
              <Search className="h-4 w-4 text-[#8E8A80] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search garment name, ID or QR token..."
                className="pl-10"
              />
            </div>
            <Select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="sm:w-52"
            >
              <option value="All">All Categories</option>
              {GARMENT_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
          </div>

          <Button variant="ghost" size="sm" onClick={toggleAll}>
            {selectedIds.length === filtered.length ? (
              <CheckSquare className="h-4 w-4 text-[#C6A16B]" />
            ) : (
              <Square className="h-4 w-4" />
            )}
            {selectedIds.length === filtered.length ? 'Deselect All' : 'Select All Visible'}
          </Button>
        </div>
      </Card>

      {/* Hang-Tag Gallery */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 no-print">
        {filtered.map((g) => {
          const isSelected = selectedIds.includes(g.id);
          return (
            <div
              key={g.id}
              className={`rounded-2xl border-2 p-4 flex flex-col items-center bg-[#FBF9F5] transition-all ${
                isSelected ? 'border-[#C6A16B] shadow-md bg-white' : 'border-[#E7E0D3]'
              }`}
            >
              {/* Select & Status top bar */}
              <div className="w-full flex items-center justify-between mb-3">
                <button
                  onClick={() => toggleSelect(g.id)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#18243A] cursor-pointer"
                >
                  {isSelected ? (
                    <CheckSquare className="h-4 w-4 text-[#C6A16B]" />
                  ) : (
                    <Square className="h-4 w-4 text-[#8E8A80]" />
                  )}
                  Select
                </button>
                <StatusBadge status={g.status} />
              </div>

              <QRHangTag garment={g} compact />

              <div className="w-full mt-3 pt-3 border-t border-[#EAE2D3] space-y-2">
                <div className="flex items-center justify-between text-[11px] text-[#6B675E]">
                  <span>Printed {g.qrPrintCount}×</span>
                  {g.qrDisabledHistory.length > 0 && (
                    <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                      <History className="h-3 w-3" /> {g.qrDisabledHistory.length} revoked
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <Button variant="subtle" size="sm" onClick={() => setSinglePreview(g)}>
                    <Printer className="h-3.5 w-3.5" /> Reprint
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setRegenTarget(g)}>
                    <RefreshCw className="h-3.5 w-3.5" /> Replace
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      toggleQREnabled(g.id, !g.qrEnabled, g.qrEnabled ? 'Manual lock' : 'Restored')
                    }
                    className={g.qrEnabled ? 'text-rose-700 hover:bg-rose-50' : 'text-emerald-700 hover:bg-emerald-50'}
                  >
                    {g.qrEnabled ? (
                      <>
                        <ShieldOff className="h-3.5 w-3.5" /> Disable
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="h-3.5 w-3.5" /> Enable
                      </>
                    )}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => openGarment(g.id)}>
                    <ExternalLink className="h-3.5 w-3.5" /> Open
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Hidden dedicated print sheet for clean 3-column printable hang tags */}
      <div className="print-only">
        <div className="print-page-grid">
          {(singlePreview ? [singlePreview] : selectedGarments).map((g) => (
            <QRHangTag key={g.id} garment={g} />
          ))}
        </div>
      </div>

      {/* Single Tag Preview Modal */}
      <Modal
        open={!!singlePreview}
        onOpenChange={(o) => !o && setSinglePreview(null)}
        title={`Reprint Tag — ${singlePreview?.id}`}
        subtitle="Genuine scannable hang-tag for physical garment attachment."
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setSinglePreview(null)}>
              Close
            </Button>
            <Button
              variant="gold"
              onClick={() => {
                if (singlePreview) recordQRPrint([singlePreview.id]);
                window.print();
              }}
            >
              <Printer className="h-4 w-4" /> Print Hang-Tag
            </Button>
          </>
        }
      >
        {singlePreview && (
          <div className="flex flex-col items-center py-2">
            <QRHangTag garment={singlePreview} />
            <p className="text-[11px] text-[#6B675E] mt-3">
              Last generated: {formatDate(singlePreview.qrGeneratedAt)}
            </p>
          </div>
        )}
      </Modal>

      {/* Bulk Print Preview Modal */}
      <Modal
        open={bulkPreviewOpen}
        onOpenChange={setBulkPreviewOpen}
        title={`Bulk Print Queue (${selectedGarments.length} Hang-Tags)`}
        subtitle="Formatted for 3-column luxury A4 print sheets with cut borders."
        size="2xl"
        footer={
          <>
            <Button variant="outline" onClick={() => setBulkPreviewOpen(false)}>
              Cancel
            </Button>
            <Button variant="gold" onClick={handleBulkPrint}>
              <Printer className="h-4 w-4" /> Print All {selectedGarments.length} Tags
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 place-items-center">
          {selectedGarments.map((g) => (
            <QRHangTag key={g.id} garment={g} compact />
          ))}
        </div>
      </Modal>

      {/* Revoke & Regenerate Token Modal */}
      <Modal
        open={!!regenTarget}
        onOpenChange={(o) => !o && setRegenTarget(null)}
        title="Disable Lost Tag & Regenerate QR"
        subtitle={regenTarget ? `${regenTarget.name} (${regenTarget.id})` : ''}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setRegenTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (regenTarget) {
                  regenerateQRToken(regenTarget.id, regenReason);
                  setRegenTarget(null);
                }
              }}
            >
              Revoke Old & Generate New
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
            Current token <strong className="font-mono">{regenTarget?.qrToken}</strong> will be archived and permanently blocked from scanning.
          </div>
          <div>
            <Label>Reason for Replacement</Label>
            <Select value={regenReason} onChange={(e) => setRegenReason(e.target.value)}>
              <option value="Lost physical hang-tag">Lost physical hang-tag</option>
              <option value="Damaged during dry cleaning">Damaged during dry cleaning</option>
              <option value="Barcode/QR faded or torn">Barcode/QR faded or torn</option>
              <option value="Security audit rotation">Security audit rotation</option>
            </Select>
          </div>
        </div>
      </Modal>
    </div>
  );
};
