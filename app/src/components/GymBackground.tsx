// Animated gym-themed background — floating weight plate rings + gradient orbs
// All animations use transform/opacity only (GPU compositor, zero layout cost)

interface PlateProps {
  size: number;
  style: React.CSSProperties;
  clockwise: boolean;
  duration: number;
  opacity: number;
}

function BgPlate({ size, style, clockwise, duration, opacity }: PlateProps) {
  const cx = size / 2;
  const r = cx * 0.72;
  const ringW = size * 0.10;
  const circ = 2 * Math.PI * r;
  const seg = circ * 75 / 360;
  const gap = circ * 15 / 360;
  const offset = circ * 82.5 / 360;

  const boltR = size * 0.034;
  const bolts = [0, 90, 180, 270].map(deg => ({
    x: cx + r * Math.cos(deg * Math.PI / 180),
    y: cx + r * Math.sin(deg * Math.PI / 180),
  }));

  return (
    <div
      className="absolute pointer-events-none"
      style={{
        ...style,
        width: size,
        height: size,
        opacity,
        animation: `${clockwise ? "gym-plate-cw" : "gym-plate-ccw"} ${duration}s linear infinite`,
      }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Outer thick ring */}
        <circle cx={cx} cy={cx} r={cx * 0.96} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={size * 0.04} />
        {/* Segmented plate ring */}
        <circle
          cx={cx} cy={cx} r={r}
          fill="none"
          stroke="rgba(255,255,255,0.9)"
          strokeWidth={ringW}
          strokeDasharray={`${seg} ${gap}`}
          strokeDashoffset={offset}
          strokeLinecap="butt"
        />
        {/* Inner hub circle */}
        <circle cx={cx} cy={cx} r={cx * 0.22} fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth={size * 0.025} />
        {/* Center hole */}
        <circle cx={cx} cy={cx} r={cx * 0.10} fill="rgba(0,0,0,0.6)" />
        {/* Bolt holes */}
        {bolts.map((b, i) => (
          <circle key={i} cx={b.x} cy={b.y} r={boltR} fill="rgba(0,0,0,0.5)" />
        ))}
      </svg>
    </div>
  );
}

interface Props {
  variant?: "auth" | "home";
}

export default function GymBackground({ variant = "auth" }: Props) {
  if (variant === "auth") {
    return (
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Gradient orbs */}
        <div
          className="absolute"
          style={{
            top: "-20%", left: "50%", transform: "translateX(-50%)",
            width: "120%", height: "65%",
            background: "radial-gradient(ellipse, rgba(255,107,0,0.22) 0%, transparent 65%)",
            animation: "gym-orb-breathe 6s ease-in-out infinite",
          }}
        />
        <div
          className="absolute"
          style={{
            bottom: "-15%", left: "-20%",
            width: "80%", height: "55%",
            background: "radial-gradient(ellipse, rgba(120,40,200,0.18) 0%, transparent 65%)",
            animation: "gym-orb-breathe 8s ease-in-out infinite 2s",
          }}
        />
        <div
          className="absolute"
          style={{
            bottom: "10%", right: "-15%",
            width: "60%", height: "45%",
            background: "radial-gradient(ellipse, rgba(255,59,122,0.14) 0%, transparent 65%)",
            animation: "gym-orb-breathe 7s ease-in-out infinite 4s",
          }}
        />

        {/* Floating weight plates */}
        <BgPlate size={300} clockwise opacity={0.055} duration={38}
          style={{ top: "-60px", right: "-80px" }} />
        <BgPlate size={220} clockwise={false} opacity={0.045} duration={52}
          style={{ bottom: "80px", left: "-70px" }} />
        <BgPlate size={150} clockwise opacity={0.035} duration={29}
          style={{ top: "35%", left: "-40px" }} />
        <BgPlate size={110} clockwise={false} opacity={0.030} duration={44}
          style={{ bottom: "25%", right: "-30px" }} />
      </div>
    );
  }

  // Home — subtler, just two plates peeking from corners
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <div
        className="absolute"
        style={{
          top: "-10%", right: "-15%",
          width: "70%", height: "50%",
          background: "radial-gradient(ellipse, rgba(255,107,0,0.12) 0%, transparent 65%)",
          animation: "gym-orb-breathe 7s ease-in-out infinite",
        }}
      />
      <BgPlate size={220} clockwise opacity={0.04} duration={42}
        style={{ top: "-50px", right: "-70px" }} />
      <BgPlate size={160} clockwise={false} opacity={0.03} duration={56}
        style={{ bottom: "120px", left: "-50px" }} />
    </div>
  );
}
