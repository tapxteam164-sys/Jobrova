import { useEffect } from "react";
import { SITE_NAME } from "../lib/config";

export function usePageTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} - Latest Jobs in Nigeria`;
  }, [title]);
}
