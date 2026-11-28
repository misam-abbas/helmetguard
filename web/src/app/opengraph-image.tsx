import { ImageResponse } from "next/og";

// The preview chat apps and social sites show when a link to the site is shared, in the app
// icon's colours. Built once when the site is built.
export const alt = "HelmetGuard: AI that spots motorcycle riders without helmets";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px 96px",
          background: "#121211",
          color: "#fcfcfb",
        }}
      >
        <svg width="132" height="132" viewBox="0 0 108 108">
          <rect width="108" height="108" rx="24" fill="#2a2a26" />
          <g transform="translate(54 54.5) scale(1.45) translate(-54 -54.5)">
            <path fill="#fcfcfb" d="M54,30 L74,37 L74,53 C74,66 65,75 54,79 C43,75 34,66 34,53 L34,37 Z" />
            <path fill="#2a2a26" d="M44,54 C44,47 48,43 54,43 C60,43 64,47 64,54 L64,58 L44,58 Z" />
          </g>
        </svg>
        <div style={{ display: "flex", fontSize: 88, fontWeight: 700, marginTop: 44, letterSpacing: -2 }}>HelmetGuard</div>
        <div style={{ display: "flex", fontSize: 40, color: "#d4d3cd", marginTop: 18, maxWidth: 960, lineHeight: 1.3 }}>
          AI that spots motorcycle riders without helmets, in live camera footage and recorded video.
        </div>
        <div style={{ display: "flex", fontSize: 28, color: "#9a9993", marginTop: 44 }}>Android app · Review website · helmetguard.vercel.app</div>
      </div>
    ),
    size,
  );
}
