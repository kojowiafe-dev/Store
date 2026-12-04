import { NextRequest, NextResponse } from 'next/server';
import { getMarketplaceListings } from '@/repositories/listing.repository';
import type { MarketplaceSearchParams } from '@/types/api.types';

const MAX_PAGE = 1000;
const MAX_LIMIT = 48;

function parseBoundedInt(raw: string | null, fallback: number, min: number, max: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const q = searchParams.get('q')?.slice(0, 120) ?? undefined;
    const category = searchParams.get('category')?.slice(0, 80) ?? undefined;
    const hall = searchParams.get('hall')?.slice(0, 80) ?? undefined;
    const rawSort = searchParams.get('sort');
    const sort: NonNullable<MarketplaceSearchParams['sort']> =
      rawSort === 'price_asc' || rawSort === 'price_desc' ? rawSort : 'recent';
    const page = parseBoundedInt(searchParams.get('page'), 1, 1, MAX_PAGE);
    const limit = parseBoundedInt(searchParams.get('limit'), 20, 1, MAX_LIMIT);

    const result = await getMarketplaceListings({
      q,
      category,
      hall,
      sort,
      page,
      limit,
    });

    return NextResponse.json(result);
  } catch (error: unknown) {
    console.error('[api/search] failed:', error);
    return NextResponse.json(
      { error: 'Failed to execute search.' },
      { status: 500 }
    );
  }
}
