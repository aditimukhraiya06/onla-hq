import { ImageResponse } from "next/og";

export async function GET() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(135deg,#8b5e3c,#c9a27a)", color: "#fff", fontSize: 512 / 4, fontWeight: 700, letterSpacing: -2 }}>
        ONLA
      </div>
    ),
    { width: 512, height: 512 }
  );
}
