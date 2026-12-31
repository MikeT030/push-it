import { useEffect, useState } from "react";
import { challengeYear } from "@/lib/challengeYear";

/** Current calendar year that updates when the app resumes or crosses midnight. */
export const useCalendarYear = () => {
  const [year, setYear] = useState(() => challengeYear());
  useEffect(() => {
    const check = () => setYear(challengeYear());
    const id = window.setInterval(check, 60_000);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
    };
  }, []);
  return year;
};
