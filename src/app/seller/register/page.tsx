import React from 'react';
import { getActiveHalls } from '@/repositories/hall.repository';
import { SellerRegisterForm } from '@/components/seller/SellerRegisterForm';

export const dynamic = 'force-dynamic';

export default async function SellerRegisterPage() {
  const halls = await getActiveHalls();
  return <SellerRegisterForm halls={halls} />;
}
