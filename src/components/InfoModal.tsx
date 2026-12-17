import { useEffect } from 'react';
import { X } from 'lucide-react';
import {
  AGENCY_CONTACT,
  type JournalistDossier,
  type LogbookEntry,
} from '../data/dossiers';

export type ModalState =
  | { type: 'closed' }
  | { type: 'agency'; dossier: JournalistDossier }
  | { type: 'confirmation'; entry: LogbookEntry };

interface InfoModalProps {
  modal: ModalState;
  onClose: () => void;
  onCopyAgency: () => void;
  onGoToLogbook: () => void;
}

export function InfoModal({
  modal,
  onClose,
  onCopyAgency,
  onGoToLogbook,
}: InfoModalProps) {
  useEffect(() => {
    if (modal.type === 'closed') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modal.type, onClose]);

  if (modal.type === 'closed') return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#140407]/82 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="info-modal-title"
      data-testid="info-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="ios-glass-card w-full max-w-lg rounded-[28px] p-6 sm:p-8 text-[#F5EFE6] shadow-2xl max-h-[90svh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4 border-b border-[#C6B39A]/18 pb-3.5">
          <h3
            id="info-modal-title"
            className="font-mono-ui text-xs uppercase tracking-widest text-[#C6B39A]"
          >
            {modal.type === 'agency'
              ? 'Kontak Agensi Penyalur'
              : 'Konfirmasi Catatan Logbook'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="inline-flex items-center gap-1 font-modern text-xs font-medium text-[#B6A48E] hover:text-[#F5EFE6] min-h-[36px] px-3 rounded-full hover:bg-[#8D3A3C]/22 cursor-pointer transition-colors"
          >
            <span>Tutup</span>
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {modal.type === 'agency' ? (
          <div className="mt-5">
            <p className="text-sm leading-relaxed text-[#D8CAB8]">
              Koordinasi undangan pers untuk{' '}
              <strong className="text-[#F5EFE6]">{modal.dossier.name}</strong> (
              {modal.dossier.ph} · {modal.dossier.desk}) disalurkan melalui meja agensi resmi PressBook.
            </p>

            <dl className="mt-5 border-t border-[#C6B39A]/18 divide-y divide-[#C6B39A]/12 text-sm">
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="font-mono-ui text-[11px] uppercase tracking-wider text-[#B09D87]">
                  PIC Agensi
                </dt>
                <dd className="font-medium text-[#F5EFE6]">{AGENCY_CONTACT.pic}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="font-mono-ui text-[11px] uppercase tracking-wider text-[#B09D87]">
                  WhatsApp Desk
                </dt>
                <dd className="font-mono-ui text-[#F5EFE6]">{AGENCY_CONTACT.whatsapp}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="font-mono-ui text-[11px] uppercase tracking-wider text-[#B09D87]">
                  Email Redaksi
                </dt>
                <dd className="font-mono-ui text-[#F5EFE6]">{AGENCY_CONTACT.email}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="font-mono-ui text-[11px] uppercase tracking-wider text-[#B09D87]">
                  Kode Dossier
                </dt>
                <dd className="font-mono-ui text-[#E4D4BE]">{modal.dossier.code}</dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  onCopyAgency();
                  onClose();
                }}
                className="pb-btn-primary px-5 py-2.5 rounded-full font-modern text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                Salin Kontak Agensi
              </button>
              <button
                type="button"
                onClick={onClose}
                className="pb-btn-secondary px-5 py-2.5 rounded-full font-modern text-xs font-medium cursor-pointer whitespace-nowrap"
              >
                Tutup
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5">
            <p className="font-mono-ui text-xs uppercase tracking-widest text-[#C6B39A]">
              Kode Tercatat: {modal.entry.id}
            </p>
            <h4 className="font-display text-2xl sm:text-3xl text-[#F5EFE6] mt-1.5 leading-snug">
              {modal.entry.title}
            </h4>
            <p className="text-sm text-[#B6A48E] mt-1">{modal.entry.org}</p>

            <dl className="mt-5 border-t border-[#C6B39A]/18 divide-y divide-[#C6B39A]/12 text-sm">
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="font-mono-ui text-[11px] uppercase tracking-wider text-[#B09D87]">
                  Jurnalis / PH
                </dt>
                <dd className="text-right text-[#F5EFE6]">{modal.entry.target}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="font-mono-ui text-[11px] uppercase tracking-wider text-[#B09D87]">
                  Jadwal
                </dt>
                <dd className="font-mono-ui text-right text-[#F5EFE6]">
                  {modal.entry.date} · {modal.entry.time} WIB
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="font-mono-ui text-[11px] uppercase tracking-wider text-[#B09D87]">
                  Lokasi
                </dt>
                <dd className="text-right text-[#F5EFE6]">{modal.entry.location}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="font-mono-ui text-[11px] uppercase tracking-wider text-[#B09D87]">
                  Status
                </dt>
                <dd className="font-mono-ui text-[#E4D4BE] text-right">
                  {modal.entry.status}
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="pb-btn-primary px-5 py-2.5 rounded-full font-modern text-xs font-semibold cursor-pointer"
              >
                Selesai
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
