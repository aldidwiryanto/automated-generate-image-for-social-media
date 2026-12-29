const META_GRAPH_BASE = 'https://graph.facebook.com/v21.0';

export async function testMetaConnection({
  accessToken,
  igUserId,
}: {
  accessToken: string;
  igUserId: string;
}): Promise<{ ok: boolean; username?: string; id?: string; error?: string }> {
  const url = `${META_GRAPH_BASE}/${encodeURIComponent(igUserId)}?fields=id,username&access_token=${encodeURIComponent(accessToken)}`;
  const res = await fetch(url);
  const data = await res.json();
  if (!res.ok || data.error) {
    return {
      ok: false,
      error: data?.error?.message || `Meta API error (${res.status})`,
    };
  }
  return { ok: true, id: data.id, username: data.username };
}

export async function publishInstagramPost({
  accessToken,
  igUserId,
  imageUrl,
  caption,
}: {
  accessToken: string;
  igUserId: string;
  imageUrl: string;
  caption: string;
}): Promise<{ mediaId: string }> {
  // Step 1: Create media container
  const createRes = await fetch(`${META_GRAPH_BASE}/${encodeURIComponent(igUserId)}/media`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      image_url: imageUrl,
      caption,
      access_token: accessToken,
    }),
  });
  const createData = await createRes.json();
  if (!createRes.ok || !createData.id) {
    throw new Error(createData?.error?.message || 'Gagal membuat media container di Meta Graph API.');
  }

  // Step 2: Publish media container
  const publishRes = await fetch(`${META_GRAPH_BASE}/${encodeURIComponent(igUserId)}/media_publish`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      creation_id: createData.id,
      access_token: accessToken,
    }),
  });
  const publishData = await publishRes.json();
  if (!publishRes.ok || !publishData.id) {
    throw new Error(publishData?.error?.message || 'Gagal mempublish post ke Instagram.');
  }

  return { mediaId: publishData.id };
}
