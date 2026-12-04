import { getActiveSponsoredBanner } from '@/repositories/ad.repository';
import { SponsoredPopup } from '@/components/ads/SponsoredPopup';

/**
 * Server half of the sponsored popup: looks up a live hall-banner campaign
 * and hands only its public fields to the client card. Render it inside
 * <Suspense fallback={null}> so the lookup never delays the page.
 */
export async function SponsoredPopupSlot() {
  const banner = await getActiveSponsoredBanner();
  return banner ? <SponsoredPopup banner={banner} /> : null;
}
