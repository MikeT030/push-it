import { useEffect, useState } from "react";

/** Current calendar year that updates when the app resumes or crosses midnight. */
export const useCalendarYear = () => {
  const [year, setYear] = useState(() => new Date().getFullYear());
  useEffect(() => {
    const check = () => setYear(new Date().getFullYear());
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
