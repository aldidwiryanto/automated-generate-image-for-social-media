import { NextResponse } from 'next/server';

const META_GRAPH_BASE = 'https://graph.facebook.com/v21.0';

interface MetaPage {
  id: string;
  name?: string;
  instagram_business_account?: {
    id: string;
    username?: string;
  };
}

export async function POST(request: Request) {
  try {
    const { meta_access_token } = await request.json();
    const token = String(meta_access_token || '').trim();

    if (!token) {
      return NextResponse.json(
        { ok: false, error: 'Meta Developers Access Token wajib diisi terlebih dahulu.' },
        { status: 400 }
      );
    }

    const url = `${META_GRAPH_BASE}/me/accounts?fields=id,name,instagram_business_account{id,username}&access_token=${encodeURIComponent(token)}`;
    const res = await fetch(url);
    const data = await res.json();

    if (!res.ok || data.error) {
      return NextResponse.json(
        { ok: false, error: data?.error?.message || `Meta API error (${res.status})` },
        { status: 400 }
      );
    }

    const pages: MetaPage[] = Array.isArray(data.data) ? data.data : [];
    const accounts = pages
      .filter((p) => p.instagram_business_account?.id)
      .map((p) => ({
        pageName: p.name || p.id,
        igUserId: p.instagram_business_account!.id,
        username: p.instagram_business_account!.username || '',
      }));

    if (accounts.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          error:
            pages.length === 0
              ? 'Tidak ada Facebook Page yang ditemukan. Pastikan akun sudah punya Facebook Page, izin business_management aktif, dan Page dicentang saat generate token.'
              : 'Facebook Page ditemukan, tetapi belum ada akun Instagram Business/Creator yang terhubung ke Page tersebut.',
        },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, accounts });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal mendeteksi ID Instagram.';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
