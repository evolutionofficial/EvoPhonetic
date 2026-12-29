// Cloudflare Pages Function: /api/lyrics
// Proxies LRCLIB search & track lookup with required User-Agent header and clean caching.

const USER_AGENT = 'EvoPhonetic/2.1 (https://evo-phonetics.pages.dev)';

function jsonResponse(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      ...extraHeaders
    }
  });
}

function stripLrcTimestamps(lrc) {
  if (!lrc) return '';
  return lrc
    .split(/\r?\n/)
    .map(line => line.replace(/^\s*\[\d{1,3}:\d{2}(?:\.\d{1,3})?\]\s*/g, '').trimEnd())
    .join('\n')
    .trim();
}

function normalizeTrack(item) {
  const plain = (item.plainLyrics || '').trim();
  const synced = (item.syncedLyrics || '').trim();
  const lyrics = plain || stripLrcTimestamps(synced);
  return {
    id: item.id,
    trackName: item.trackName || item.name || 'Untitled',
    artistName: item.artistName || 'Unknown Artist',
    albumName: item.albumName || '',
    duration: typeof item.duration === 'number' ? Math.round(item.duration) : null,
    instrumental: !!item.instrumental,
    hasLyrics: lyrics.length > 0,
    hasSynced: synced.length > 0,
    lyrics
  };
}

export async function onRequestGet({ request }) {
  const url = new URL(request.url);
  const q = (url.searchParams.get('q') || '').trim();
  const id = (url.searchParams.get('id') || '').trim();

  if (!q && !id) {
    return jsonResponse({ error: 'Parameter q atau id wajib diisi.' }, 400);
  }

  let upstreamUrl;
  if (id) {
    if (!/^\d+$/.test(id)) {
      return jsonResponse({ error: 'Parameter id harus berupa angka.' }, 400);
    }
    upstreamUrl = `https://lrclib.net/api/get/${id}`;
  } else {
    upstreamUrl = `https://lrclib.net/api/search?q=${encodeURIComponent(q)}`;
  }

  try {
    const res = await fetch(upstreamUrl, {
      headers: {
        'User-Agent': USER_AGENT,
        'Accept': 'application/json'
      }
    });

    if (res.status === 404) {
      return jsonResponse(id ? { error: 'Lirik tidak ditemukan.' } : { results: [] }, id ? 404 : 200);
    }

    if (!res.ok) {
      return jsonResponse({ error: `LRCLIB error (${res.status}).` }, 502);
    }

    const data = await res.json();
    if (id) {
      return jsonResponse(normalizeTrack(data), 200, {
        'Cache-Control': 'public, max-age=3600'
      });
    }

    const results = Array.isArray(data)
      ? data.map(normalizeTrack).slice(0, 20)
      : [];

    return jsonResponse({ results }, 200, {
      'Cache-Control': 'public, max-age=300'
    });
  } catch (err) {
    return jsonResponse({ error: 'Gagal menghubungi LRCLIB.' }, 502);
  }
}
