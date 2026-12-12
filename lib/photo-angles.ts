import anglesJson from "@/content/photo-angles.json";

export type PhotoAngle = {
  location: number;
  /** World-space yaw in degrees, 0–360. */
  yaw: number;
  /** World-space pitch in degrees, -90–90. */
  pitch: number;
  /** Assumed horizontal field of view in degrees, 20–150. */
  span: number;
  source: "manual" | "auto";
};

export type PhotoAngles = Record<string, PhotoAngle>;

export const defaultPhotoAngles = anglesJson as PhotoAngles;
