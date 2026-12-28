import { afterEach, describe, it, expect, vi } from "vitest";
import dayjs from "dayjs";
import { formatTime, isTimeComplete, parseTime, today } from "../../src/utils/time";

describe("time", () => {
  afterEach(() => { vi.useRealTimers(); });

  it("uses the local date for today", () => {
    vi.useFakeTimers();
    for (const hour of [0, 12, 23]) {
      vi.setSystemTime(new Date(2026, 0, 31, hour, 30));
      expect(today()).toBe("2026-01-31");
    }
  });

  it("converts optional times", () => {
    expect(formatTime(parseTime("15:39:39"))).toBe("15:39:39");
    expect(formatTime(parseTime(null))).toBe("");
    expect(isTimeComplete(null)).toBe(true);
    expect(isTimeComplete(dayjs("invalid"))).toBe(false);
  });
});
