const DUST = [
  { left: "48%",  top: "22%", delay: "0s",    dur: "5.5s", size: 2   },
  { left: "52%",  top: "38%", delay: "1.8s",  dur: "6.2s", size: 1.5 },
  { left: "46%",  top: "31%", delay: "3.1s",  dur: "5.0s", size: 1   },
  { left: "54%",  top: "18%", delay: "0.7s",  dur: "7.0s", size: 1.5 },
  { left: "50%",  top: "45%", delay: "2.5s",  dur: "5.8s", size: 1   },
];

export default function StadiumBackground() {
  return (
    <>
      {/* ── BEAM CONE — conic gradient from top-center ── */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `conic-gradient(
            from 0deg at 50% 0%,
            transparent 0deg,
            transparent 157deg,
            rgba(255,175,65,0.03)  163deg,
            rgba(255,195,80,0.18)  169deg,
            rgba(255,215,100,0.34) 174deg,
            rgba(255,225,110,0.42) 178deg,
            rgba(255,230,115,0.45) 180deg,
            rgba(255,225,110,0.42) 182deg,
            rgba(255,215,100,0.34) 186deg,
            rgba(255,195,80,0.18)  191deg,
            rgba(255,175,65,0.03)  197deg,
            transparent 203deg,
            transparent 360deg
          )`,
          animation: "beam-breathe 7s ease-in-out infinite",
        }}
      />

      {/* ── RADIAL ATTENUATION — dims the beam further from source ── */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `radial-gradient(
            ellipse 60% 85% at 50% 0%,
            rgba(255,200,80,0.20) 0%,
            rgba(255,150,40,0.10) 28%,
            transparent 60%
          )`,
        }}
      />

      {/* ── LIGHT FIXTURE — bright point at the very top ── */}
      <div
        className="absolute pointer-events-none"
        style={{
          top: 0,
          left: "50%",
          transform: "translateX(-50%)",
          width: "180px",
          height: "72px",
          background: `radial-gradient(ellipse 55% 85% at 50% 0%,
            rgba(255,250,210,1.0)  0%,
            rgba(255,210,90,0.75)  18%,
            rgba(255,160,50,0.35)  40%,
            transparent 68%
          )`,
          filter: "blur(1.5px)",
        }}
      />

      {/* ── FRESNEL EDGES — subtle bright line at beam boundary ── */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `conic-gradient(
            from 0deg at 50% 0%,
            transparent 0deg,
            transparent 168deg,
            rgba(255,240,180,0.14) 170deg,
            transparent 172deg,
            transparent 188deg,
            rgba(255,240,180,0.14) 190deg,
            transparent 192deg,
            transparent 360deg
          )`,
        }}
      />

      {/* ── DUST PARTICLES — floating motes in the beam ── */}
      {DUST.map((p, i) => (
        <div
          key={i}
          className="absolute pointer-events-none rounded-full"
          style={{
            left: p.left,
            top: p.top,
            width: `${p.size}px`,
            height: `${p.size}px`,
            background: "rgba(255,230,160,0.7)",
            animation: `dust-float ${p.dur} ease-in-out ${p.delay} infinite`,
            filter: "blur(0.5px)",
          }}
        />
      ))}

      {/* ── STRONG VIGNETTE — dark edges for drama ── */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 140% 115% at 50% 50%, transparent 25%, rgba(0,0,0,0.88) 100%)",
        }}
      />

      {/* ── COOL FLOOR HINT — purple/indigo at the very bottom ── */}
      <div
        className="absolute bottom-0 left-0 right-0 pointer-events-none"
        style={{
          height: "22%",
          background:
            "linear-gradient(to bottom, transparent, rgba(55,15,110,0.14))",
        }}
      />
    </>
  );
}
