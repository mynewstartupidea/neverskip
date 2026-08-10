import { supabase } from "./supabase";

export interface CirclePhoto {
  id: string;
  userId: string;
  displayName: string;
  photoUrl: string;
}

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export async function fetchTodayCirclePhotos(circleCode: string): Promise<CirclePhoto[]> {
  const today = todayIso();

  const { data, error } = await supabase
    .from("ns_circle_photos")
    .select("id, user_id, display_name, photo_url")
    .eq("circle_code", circleCode)
    .eq("photo_date", today)
    .order("created_at", { ascending: true });

  if (error) console.error("[photos] fetch error:", error.message, error.code);

  const rows = data ?? [];

  // Re-sign each photo URL so private bucket access works
  const signed = await Promise.all(
    rows.map(async (row) => {
      const path = `${circleCode}/${row.user_id}/${today}.jpg`;
      const { data: s } = await supabase.storage
        .from("ns-gym-photos")
        .createSignedUrl(path, 60 * 60 * 6); // 6-hour viewing window
      return {
        id: row.id,
        userId: row.user_id,
        displayName: row.display_name ?? "Member",
        photoUrl: s?.signedUrl ?? row.photo_url,
      };
    })
  );

  return signed;
}

export async function uploadCirclePhoto(
  file: File,
  circleCode: string,
  userId: string,
  displayName: string,
): Promise<string | null> {
  const date = todayIso();
  const path = `${circleCode}/${userId}/${date}.jpg`;

  const { error: storageError } = await supabase.storage
    .from("ns-gym-photos")
    .upload(path, file, { upsert: true, contentType: "image/jpeg" });

  if (storageError) {
    console.error("Photo upload failed:", storageError.message);
    return null;
  }

  const { data: signedData, error: signError } = await supabase.storage
    .from("ns-gym-photos")
    .createSignedUrl(path, 60 * 60 * 24 * 7); // 7-day signed URL

  if (signError || !signedData?.signedUrl) {
    console.error("Signed URL failed:", signError?.message);
    return null;
  }

  const { error: dbError } = await supabase.from("ns_circle_photos").upsert(
    {
      user_id: userId,
      circle_code: circleCode,
      photo_date: date,
      photo_url: signedData.signedUrl,
      display_name: displayName,
    },
    { onConflict: "user_id,photo_date,circle_code" },
  );

  if (dbError) {
    console.error("Photo record failed:", dbError.message);
    return null;
  }

  return signedData.signedUrl;
}

export async function deleteMyPhotoToday(circleCode: string, userId: string): Promise<void> {
  const date = todayIso();
  await supabase
    .from("ns_circle_photos")
    .delete()
    .eq("user_id", userId)
    .eq("circle_code", circleCode)
    .eq("photo_date", date);

  await supabase.storage
    .from("ns-gym-photos")
    .remove([`${circleCode}/${userId}/${date}.jpg`]);
}

export function compressImage(file: File, maxPx = 1200, quality = 0.78): Promise<File> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, maxPx / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => resolve(blob ? new File([blob], "gym.jpg", { type: "image/jpeg" }) : file),
        "image/jpeg",
        quality,
      );
    };
    img.onerror = () => resolve(file);
    img.src = url;
  });
}
