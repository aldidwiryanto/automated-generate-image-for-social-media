import { ImageResponse } from 'next/og';
import sharp from 'sharp';
import { DEFAULT_POSTER_META, type PosterMeta } from './presets';

export { DEFAULT_POSTER_META, type PosterMeta };

function parseSpeaker(raw: string): { name: string; role: string } {
  const parts = raw.split('|').map((s) => s.trim());
  return {
    name: parts[0] || raw.trim() || 'Narasumber',
    role: parts[1] || 'Pemateri',
  };
}

function parseList(raw: string, maxItems: number): string[] {
  return raw
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, maxItems);
}

export async function renderPosterOverlay({
  backgroundBuffer,
  meta,
}: {
  backgroundBuffer: Buffer;
  meta: PosterMeta;
}): Promise<{ buffer: Buffer; mimeType: string }> {
  // Normalize AI background to exact 1080x1350 JPEG data URL for fast, crisp compositing
  const normalizedBg = await sharp(backgroundBuffer)
    .resize(1080, 1350, { fit: 'cover', position: 'center' })
    .jpeg({ quality: 88 })
    .toBuffer();

  const bgDataUrl = `data:image/jpeg;base64,${normalizedBg.toString('base64')}`;

  const speaker1 = parseSpeaker(meta.narasumber_1);
  const speaker2 = parseSpeaker(meta.narasumber_2);
  const benefits = parseList(meta.benefit, 4);
  const requirements = parseList(meta.syarat, 3);
  const titleText = (meta.judul_acara || DEFAULT_POSTER_META.judul_acara).toUpperCase();
  const subtitleText = meta.subjudul || DEFAULT_POSTER_META.subjudul;

  const response = new ImageResponse(
    (
      <div
        style={{
          width: '1080px',
          height: '1350px',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
          backgroundColor: '#eaf3ff',
          fontFamily: 'sans-serif',
          overflow: 'hidden',
        }}
      >
        {/* Layer 1: AI-generated background & speakers */}
        <img
          src={bgDataUrl}
          alt=""
          width={1080}
          height={1350}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '1080px',
            height: '1350px',
            objectFit: 'cover',
          }}
        />

        {/* Layer 2: Soft top light-blue/white readability gradient */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '1080px',
            height: '330px',
            display: 'flex',
            background:
              'linear-gradient(180deg, rgba(235,244,255,0.94) 0%, rgba(235,244,255,0.78) 58%, rgba(235,244,255,0) 100%)',
          }}
        />

        {/* Layer 3: Soft bottom light-blue mist gradient for bottom info cards */}
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            width: '1080px',
            height: '620px',
            display: 'flex',
            background:
              'linear-gradient(0deg, rgba(235,244,255,0.98) 0%, rgba(235,244,255,0.94) 68%, rgba(235,244,255,0) 100%)',
          }}
        />

        {/* Top Accent Corners (Campus Official Poster Style) */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            paddingTop: '44px',
            paddingLeft: '54px',
            paddingRight: '54px',
            width: '100%',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              backgroundColor: 'rgba(17, 55, 117, 0.08)',
              border: '1.5px solid rgba(17, 55, 117, 0.22)',
              borderRadius: '999px',
              padding: '6px 20px',
              marginBottom: '18px',
            }}
          >
            <div
              style={{
                width: '10px',
                height: '10px',
                borderRadius: '999px',
                backgroundColor: '#eab308',
                display: 'flex',
              }}
            />
            <span
              style={{
                fontSize: '18px',
                fontWeight: 700,
                letterSpacing: '0.12em',
                color: '#123b7a',
                textTransform: 'uppercase',
              }}
            >
              PROGRAM PELATIHAN &amp; WORKSHOP
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              textAlign: 'center',
              justifyContent: 'center',
              fontSize: titleText.length > 22 ? '52px' : '64px',
              fontWeight: 900,
              letterSpacing: '-0.02em',
              lineHeight: 1.08,
              color: '#103775',
              textShadow: '0 4px 18px rgba(255,255,255,0.95)',
            }}
          >
            {titleText}
          </div>

          <div
            style={{
              display: 'flex',
              textAlign: 'center',
              justifyContent: 'center',
              marginTop: '12px',
              fontSize: '28px',
              fontWeight: 600,
              color: '#1d4f9c',
              backgroundColor: 'rgba(255,255,255,0.72)',
              borderRadius: '999px',
              padding: '6px 26px',
            }}
          >
            {subtitleText}
          </div>
        </div>

        {/* Spacer over Center Speakers Portrait */}
        <div style={{ flex: 1, display: 'flex' }} />

        {/* Speaker Name & Role Pills */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            paddingLeft: '54px',
            paddingRight: '54px',
            marginBottom: '22px',
            width: '100%',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', maxWidth: '450px' }}>
            <div
              style={{
                display: 'flex',
                fontSize: '24px',
                fontWeight: 800,
                color: '#0f2d5e',
                backgroundColor: 'rgba(255,255,255,0.92)',
                padding: '6px 16px',
                borderRadius: '10px',
                boxShadow: '0 4px 12px rgba(16,55,117,0.16)',
              }}
            >
              {speaker1.name}
            </div>
            <div
              style={{
                display: 'flex',
                fontSize: '16px',
                fontWeight: 700,
                color: '#ffffff',
                backgroundColor: '#1d56a8',
                padding: '4px 14px',
                borderRadius: '8px',
                marginTop: '6px',
              }}
            >
              {speaker1.role}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', maxWidth: '450px' }}>
            <div
              style={{
                display: 'flex',
                fontSize: '24px',
                fontWeight: 800,
                color: '#0f2d5e',
                backgroundColor: 'rgba(255,255,255,0.92)',
                padding: '6px 16px',
                borderRadius: '10px',
                boxShadow: '0 4px 12px rgba(16,55,117,0.16)',
              }}
            >
              {speaker2.name}
            </div>
            <div
              style={{
                display: 'flex',
                fontSize: '16px',
                fontWeight: 700,
                color: '#ffffff',
                backgroundColor: '#1d56a8',
                padding: '4px 14px',
                borderRadius: '8px',
                marginTop: '6px',
              }}
            >
              {speaker2.role}
            </div>
          </div>
        </div>

        {/* Bottom Official Blue Info Cards */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            paddingLeft: '48px',
            paddingRight: '48px',
            paddingBottom: '26px',
            width: '100%',
          }}
        >
          {/* Row 1: Date | Time | Location */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: 'linear-gradient(135deg, #2160bd 0%, #103775 100%)',
              border: '2.5px solid rgba(255,255,255,0.9)',
              borderRadius: '20px',
              padding: '20px 28px',
              color: '#ffffff',
              boxShadow: '0 10px 24px rgba(16,55,117,0.24)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flex: 1 }}>
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '12px',
                  backgroundColor: 'rgba(255,255,255,0.16)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '20px',
                  fontWeight: 800,
                  color: '#fde047',
                }}
              >
                TGL
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '13px', color: '#bfdbfe', fontWeight: 700, letterSpacing: '0.06em' }}>
                  TANGGAL
                </span>
                <span style={{ fontSize: '20px', fontWeight: 800 }}>{meta.tanggal}</span>
              </div>
            </div>

            <div style={{ width: '2px', height: '42px', backgroundColor: 'rgba(255,255,255,0.25)', margin: '0 16px', display: 'flex' }} />

            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flex: 1 }}>
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '12px',
                  backgroundColor: 'rgba(255,255,255,0.16)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '20px',
                  fontWeight: 800,
                  color: '#fde047',
                }}
              >
                JAM
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '13px', color: '#bfdbfe', fontWeight: 700, letterSpacing: '0.06em' }}>
                  WAKTU
                </span>
                <span style={{ fontSize: '20px', fontWeight: 800 }}>{meta.jam}</span>
              </div>
            </div>

            <div style={{ width: '2px', height: '42px', backgroundColor: 'rgba(255,255,255,0.25)', margin: '0 16px', display: 'flex' }} />

            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flex: 1 }}>
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '12px',
                  backgroundColor: 'rgba(255,255,255,0.16)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '18px',
                  fontWeight: 800,
                  color: '#fde047',
                }}
              >
                LOK
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '13px', color: '#bfdbfe', fontWeight: 700, letterSpacing: '0.06em' }}>
                  LOKASI
                </span>
                <span style={{ fontSize: '19px', fontWeight: 800 }}>{meta.lokasi}</span>
              </div>
            </div>
          </div>

          {/* Row 2: Benefit Card | Requirements & Contact Card */}
          <div style={{ display: 'flex', gap: '16px', width: '100%' }}>
            {/* Left: Benefit */}
            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                background: 'linear-gradient(145deg, #2568cc 0%, #134187 100%)',
                border: '2.5px solid rgba(255,255,255,0.9)',
                borderRadius: '20px',
                padding: '20px 22px',
                color: '#ffffff',
                boxShadow: '0 8px 20px rgba(16,55,117,0.2)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignSelf: 'flex-start',
                  backgroundColor: '#fef08a',
                  color: '#0f2d5e',
                  fontSize: '15px',
                  fontWeight: 800,
                  letterSpacing: '0.05em',
                  padding: '5px 14px',
                  borderRadius: '999px',
                  marginBottom: '12px',
                }}
              >
                BENEFIT PESERTA
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {benefits.map((item, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '18px', fontWeight: 600 }}>
                    <div
                      style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '999px',
                        backgroundColor: '#fde047',
                        display: 'flex',
                        flexShrink: 0,
                      }}
                    />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Requirements + Contact */}
            <div
              style={{
                flex: 1.25,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                background: 'linear-gradient(145deg, #2568cc 0%, #134187 100%)',
                border: '2.5px solid rgba(255,255,255,0.9)',
                borderRadius: '20px',
                padding: '20px 22px',
                color: '#ffffff',
                boxShadow: '0 8px 20px rgba(16,55,117,0.2)',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <div
                  style={{
                    display: 'flex',
                    alignSelf: 'flex-start',
                    backgroundColor: '#ffffff',
                    color: '#103775',
                    fontSize: '15px',
                    fontWeight: 800,
                    letterSpacing: '0.05em',
                    padding: '5px 14px',
                    borderRadius: '999px',
                    marginBottom: '12px',
                  }}
                >
                  INFO &amp; SYARAT PENDAFTARAN
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                  {requirements.map((item, idx) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '17px', fontWeight: 500 }}>
                      <div
                        style={{
                          width: '7px',
                          height: '7px',
                          borderRadius: '999px',
                          backgroundColor: '#93c5fd',
                          display: 'flex',
                          flexShrink: 0,
                        }}
                      />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginTop: '14px',
                  backgroundColor: 'rgba(9, 26, 61, 0.45)',
                  border: '1.5px solid rgba(254, 240, 138, 0.55)',
                  borderRadius: '12px',
                  padding: '10px 16px',
                }}
              >
                <span style={{ fontSize: '14px', fontWeight: 800, color: '#fde047', letterSpacing: '0.06em' }}>
                  CONTACT PERSON
                </span>
                <span style={{ fontSize: '18px', fontWeight: 800, color: '#ffffff' }}>
                  {meta.kontak}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Official Navy Footer Bar (also cleanly masks corner AI watermark) */}
        <div
          style={{
            position: 'relative',
            width: '1080px',
            height: '58px',
            backgroundColor: '#103775',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#ffffff',
            fontSize: '20px',
            fontWeight: 700,
            letterSpacing: '0.04em',
          }}
        >
          {meta.penyelenggara}
        </div>
      </div>
    ),
    {
      width: 1080,
      height: 1350,
    }
  );

  const pngBuffer = Buffer.from(await response.arrayBuffer());
  const jpegBuffer = await sharp(pngBuffer).jpeg({ quality: 92, mozjpeg: true }).toBuffer();

  return { buffer: jpegBuffer, mimeType: 'image/jpeg' };
}
