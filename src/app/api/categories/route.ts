import { NextResponse } from 'next/server';
import { getActiveCategories } from '@/repositories/category.repository';

export async function GET() {
  try {
    const categories = await getActiveCategories();
    return NextResponse.json(categories);
  } catch (error: unknown) {
    console.error('[api/categories] failed:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve categories.' },
      { status: 500 }
    );
  }
}
