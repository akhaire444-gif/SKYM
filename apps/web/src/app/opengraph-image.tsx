import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "SKYM TECH SOLUTIONS — Casters, Wheels, Trolleys & PU Components";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#07223F",
          color: "#FFFFFF",
          padding: "56px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
          <span
            style={{
              fontSize: 18,
              letterSpacing: "0.14em",
              color: "#EE682B",
              fontWeight: 700,
            }}
          >
            INNOVATE • INTEGRATE • ELEVATE
          </span>
          <h1
            style={{
              fontSize: 58,
              fontWeight: 800,
              lineHeight: 1.1,
              marginTop: 20,
              marginBottom: 16,
            }}
          >
            SKYM TECH SOLUTIONS
          </h1>
          <p style={{ fontSize: 28, color: "#CBD5E1", margin: 0 }}>
            Casters, Wheels, Trolleys &amp; Industrial Polyurethane Components
          </p>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            borderTop: "2px solid #1E3A5F",
            paddingTop: 24,
            fontSize: 20,
            color: "#E2E8F0",
          }}
        >
          <span>Bhosari, Haveli, Pune – 411039</span>
          <span>PU: 7083999044 | Casters: 9226728199</span>
        </div>
      </div>
    ),
    size
  );
}
