/**
 * widgets/JoinQr.tsx — the plan's public pages as BOUND QR codes and links.
 *
 * @since 2026-11-26 (a QR view asked for its page by an entity the page has no link to and
 *        read „noch nicht veröffentlicht“ over a published page)
 *
 * GENERATED FROM THE PLAN — one component and one hook per public page, already tied to
 * its page. Place it; never name an entity or a slug, never call PublicPageQr or
 * usePublicPageLink yourself for a page listed here:
 *   <MitgliedsantragQr size="34vh" />   → #/public/mitgliedsantrag (one link for everybody)
 * Every component takes the QR's own props (size, showLink, linkClassName …).
 */
import { PublicPageQr, usePublicPageLink, type PublicPageQrProps } from '@/components/widgets/PublicPageQr';

type QrProps = Omit<PublicPageQrProps, 'entity' | 'recordId' | 'page'>;
type ForRecord = QrProps & { recordId: string | null | undefined };

/** „mitgliedsantrag“ — one link for everybody — Antragsteller füllen den Mitgliedsantrag in sechs Schritten aus: Mitgliedsart (bei ermäßigt mit Nachweis, bei Fördermitglied mit Betrag), persönliche Angaben (u */
export function MitgliedsantragQr(qr: QrProps) {
  return <PublicPageQr entity="" recordId={null} page="mitgliedsantrag" {...qr} />;
}
export function useMitgliedsantragLink() {
  return usePublicPageLink('', null, 'mitgliedsantrag');
}
