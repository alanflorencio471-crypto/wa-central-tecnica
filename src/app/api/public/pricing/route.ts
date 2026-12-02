import { NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/server';
import { getPricingTable } from '@/lib/pricing-server';

export const dynamic = 'force-dynamic';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET() {
  try {
    const supabase = createAdminSupabase();
    const pricing = await getPricingTable(supabase);
    return NextResponse.json(
      { pricing },
      {
        status: 200,
        headers: {
          ...CORS_HEADERS,
          'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
        },
      }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao carregar tabela pública.' },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
