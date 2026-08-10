interface AvatarProps {
  photo?: string | null;
  initials: string;
  color: string;
  size?: number;
  className?: string;
}

export default function Avatar({ photo, initials, color, size = 40, className = "" }: AvatarProps) {
  if (photo) {
    return (
      <img
        src={photo}
        alt=""
        className={`rounded-full object-cover shrink-0 ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <div
      className={`rounded-full bg-gradient-to-br ${color} flex items-center justify-center text-white font-semibold shrink-0 ${className}`}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.35) }}
    >
      {initials}
    </div>
  );
}
