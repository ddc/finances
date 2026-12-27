import { useEffect, useState } from "react";
import { listExpenseCategories } from "../api/lookups";

export function usePersonalEnabled(): boolean {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    let active = true;
    listExpenseCategories("PERSONAL")
      .then((categories) => { if (active) setEnabled(categories.length > 0); })
      .catch(() => { if (active) setEnabled(false); });
    return () => { active = false; };
  }, []);

  return enabled;
}
