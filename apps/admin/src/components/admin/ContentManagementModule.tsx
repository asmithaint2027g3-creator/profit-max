import React, { useState } from 'react';
import { CheckCircle2, FileText } from 'lucide-react';
import { adminFetch } from '../../auth/pkceClient';

export function ContentManagementModule({
  contentData,
  onRefresh,
  setNotice,
  setError,
}: {
  contentData: any;
  onRefresh: () => void;
  setNotice: (msg: string | null) => void;
  setError: (msg: string | null) => void;
}) {
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const offerings = contentData?.offerings || [];
  const industries = contentData?.industries || [];
  const capabilities = contentData?.capabilities || [];

  async function updateOfferingStatus(offeringId: string, status: string) {
    setUpdatingId(offeringId);
    setError(null);
    setNotice(null);
    try {
      const res = await adminFetch('/api/admin/content', {
        method: 'PATCH',
        body: JSON.stringify({ offeringId, status }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Failed to update offering status.');
      } else {
        setNotice(`Offering status updated to ${status}.`);
        onRefresh();
      }
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <div className="text-xs font-medium text-[#64748B]">Offerings Catalog</div>
          <div className="mt-1 text-2xl font-bold text-[#0F172A]">{offerings.length}</div>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <div className="text-xs font-medium text-[#64748B]">Target Industries</div>
          <div className="mt-1 text-2xl font-bold text-[#0F172A]">{industries.length}</div>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <div className="text-xs font-medium text-[#64748B]">Mapped Capabilities</div>
          <div className="mt-1 text-2xl font-bold text-[#0F172A]">{capabilities.length}</div>
        </div>
      </div>

      <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
        <div className="mb-4 flex items-center gap-2">
          <FileText className="h-4 w-4 text-[#2563EB]" />
          <h2 className="text-sm font-semibold text-[#0F172A]">
            Digital Presence Offerings Governance (Draft → Review → Published)
          </h2>
        </div>

        {offerings.length === 0 ? (
          <p className="text-xs text-[#64748B]">No offering records returned from Supabase.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                  <th className="py-2 pr-4">Code</th>
                  <th className="py-2 pr-4">Offering Name</th>
                  <th className="py-2 pr-4">Slug</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2">Workflow Action</th>
                </tr>
              </thead>
              <tbody>
                {offerings.map((o: any) => (
                  <tr key={o.id} className="border-b border-[#E2E8F0] last:border-0">
                    <td className="py-2.5 pr-4 font-semibold text-[#2563EB]">{o.code}</td>
                    <td className="py-2.5 pr-4 font-medium text-[#0F172A]">{o.name}</td>
                    <td className="py-2.5 pr-4 text-[#64748B]">{o.slug}</td>
                    <td className="py-2.5 pr-4">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-[#10B981]">
                        <CheckCircle2 className="h-3 w-3" /> {o.status || 'published'}
                      </span>
                    </td>
                    <td className="py-2.5">
                      <select
                        value={o.status || 'published'}
                        disabled={updatingId === o.id}
                        onChange={(e) => updateOfferingStatus(o.id, e.target.value)}
                        className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 text-xs text-[#0F172A]"
                      >
                        <option value="draft">Draft</option>
                        <option value="review">In Review</option>
                        <option value="published">Published</option>
                        <option value="archived">Archived</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
