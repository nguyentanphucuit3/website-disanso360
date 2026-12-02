export type TourHotspot = {
  id: string;
  type: "INFO" | "QUESTION" | "LINK";
  yaw: number; // độ
  pitch: number; // độ
  title: string;
  content: string | null;
  imageUrl: string | null;
  audioUrl: string | null;
  videoUrl: string | null;
  targetSceneId: string | null;
};

export type TourScene = {
  id: string;
  title: string;
  panoramaUrl: string;
  thumbUrl: string | null;
  haov: number | null;
  vaov: number | null;
  defaultYaw: number;
  defaultPitch: number;
  hotspots: TourHotspot[];
};
