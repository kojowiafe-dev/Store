import { ImageResponse } from 'next/og';

export const size = {
  width: 192,
  height: 192,
};

export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#001F3F',
          borderRadius: '40px',
          position: 'relative',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            color: '#FFFFFF',
            fontSize: 84,
            fontWeight: 800,
            letterSpacing: '-0.04em',
          }}
        >
          CS
        </div>
        <div
          style={{
            position: 'absolute',
            top: 28,
            right: 28,
            width: 26,
            height: 26,
            borderRadius: '9999px',
            backgroundColor: '#10B981',
          }}
        />
      </div>
    ),
    {
      ...size,
    }
  );
}
