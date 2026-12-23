import { TourExperience } from "@/components/TourExperience";
import { listGuideRecordings } from "@/lib/guide-recordings";

export default function TourPage() {
  return <TourExperience guideRecordings={listGuideRecordings()} />;
}
