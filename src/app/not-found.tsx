import { StatusPage } from "@/components/layout/status-page";
import { LostInSpace } from "@/components/illustrations/animated";

export default function NotFound() {
  return (
    <StatusPage code="404" title="We can’t find that page" art={<LostInSpace />}>
      The link may be broken, or the page may have moved or been removed.
    </StatusPage>
  );
}
