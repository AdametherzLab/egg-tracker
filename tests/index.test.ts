import { describe, it, expect } from "bun:test";
import {
  createTracker,
  calculateAverage,
  detectProductionDrops,
  type EggEntry,
  type Tracker,
  type ProductionDrop
} from "../src/index.ts";

describe("egg-tracker public API", () => {
  it("should store a valid entry and retrieve it via getEntries", () => {
    const tracker: Tracker = createTracker();
    const entryData = {
      date: "2024-03-15",
      coopId: "main-coop",
      breed: "Rhode Island Red",
      count: 6,
      notes: "First spring collection"
    };
    
    const stored = tracker.addEntry(entryData);
    
    expect(stored.id).toBeDefined();
    expect(typeof stored.id).toBe("string");
    expect(stored.date).toBe(entryData.date);
    expect(stored.coopId).toBe(entryData.coopId);
    expect(stored.breed).toBe(entryData.breed);
    expect(stored.count).toBe(entryData.count);
    expect(stored.notes).toBe(entryData.notes);
    
    const allEntries = tracker.getEntries();
    expect(allEntries).toHaveLength(1);
    expect(allEntries[0]).toEqual(stored);
  });

  it("should throw RangeError when adding entry with negative count", () => {
    const tracker: Tracker = createTracker();
    const invalidEntry = {
      date: "2024-03-15",
      coopId: "main-coop",
      breed: "Leghorn",
      count: -5
    };
    
    expect(() => tracker.addEntry(invalidEntry)).toThrow(RangeError);
    expect(() => tracker.addEntry(invalidEntry)).toThrow(/count must be non-negative|negative.*count/i);
  });

  it("should filter entries by coopId and date range", () => {
    const tracker: Tracker = createTracker();
    
    tracker.addEntry({ date: "2024-01-10", coopId: "coop-a", breed: "Leghorn", count: 5 });
    tracker.addEntry({ date: "2024-01-15", coopId: "coop-a", breed: "Leghorn", count: 6 });
    tracker.addEntry({ date: "2024-01-12", coopId: "coop-b", breed: "Plymouth Rock", count: 4 });
    tracker.addEntry({ date: "2024-01-20", coopId: "coop-b", breed: "Plymouth Rock", count: 5 });
    
    const coopAEntries = tracker.getEntries({ coopId: "coop-a" });
    expect(coopAEntries).toHaveLength(2);
    expect(coopAEntries.every(e => e.coopId === "coop-a")).toBe(true);
    
    const rangeEntries = tracker.getEntries({
      dateRange: { start: "2024-01-10", end: "2024-01-12" }
    });
    expect(rangeEntries).toHaveLength(2);
    const dates = rangeEntries.map(e => e.date).sort();
    expect(dates).toEqual(["2024-01-10", "2024-01-12"]);
    
    const combinedEntries = tracker.getEntries({
      coopId: "coop-a",
      dateRange: { start: "2024-01-01", end: "2024-01-12" }
    });
    expect(combinedEntries).toHaveLength(1);
    expect(combinedEntries[0].date).toBe("2024-01-10");
    expect(combinedEntries[0].coopId).toBe("coop-a");
  });

  it("should calculate correct weekly average for known dataset", () => {
    const entries: EggEntry[] = [
      { id: "1", date: "2024-01-01", coopId: "c1", breed: "Leghorn", count: 5 },
      { id: "2", date: "2024-01-02", coopId: "c1", breed: "Leghorn", count: 6 },
      { id: "3", date: "2024-01-03", coopId: "c1", breed: "Leghorn", count: 5 },
      { id: "4", date: "2024-01-04", coopId: "c1", breed: "Leghorn", count: 7 },
      { id: "5", date: "2024-01-05", coopId: "c1", breed: "Leghorn", count: 6 },
      { id: "6", date: "2024-01-06", coopId: "c1", breed: "Leghorn", count: 5 },
      { id: "7", date: "2024-01-07", coopId: "c1", breed: "Leghorn", count: 6 }
    ];
    
    const result = calculateAverage(entries, "weekly");
    
    expect(result.period).toBe("weekly");
    expect(result.totalEggs).toBe(40);
    expect(result.entryCount).toBe(7);
    expect(result.average).toBe(5.714285714285714);
    expect(result.dateRange.start).toBe("2024-01-01");
    expect(result.dateRange.end).toBe("2024-01-07");
  });

  it("should detect significant production drop with correct severity", () => {
    const entries: EggEntry[] = [
      { id: "b1", date: "2024-01-01", coopId: "c1", breed: "Leghorn", count: 10 },
      { id: "b2", date: "2024-01-02", coopId: "c1", breed: "Leghorn", count: 10 },
      { id: "b3", date: "2024-01-03", coopId: "c1", breed: "Leghorn", count: 10 },
      { id: "r1", date: "2024-01-04", coopId: "c1", breed: "Leghorn", count: 3 },
      { id: "r2", date: "2024-01-05", coopId: "c1", breed: "Leghorn", count: 3 }
    ];
    
    const drops: ProductionDrop[] = detectProductionDrops(entries, {
      baselineWindowDays: 3,
      recentWindowDays: 2,
      thresholdPercent: 20
    });
    
    expect(drops).toHaveLength(1);
    expect(drops[0].previousAverage).toBe(10);
    expect(drops[0].currentAverage).toBe(3);
    expect(drops[0].dropPercent).toBe(70);
    expect(drops[0].severity).toBe("severe");
    expect(drops[0].detectedAt).toBe("2024-01-05");
    expect(drops[0].coopId).toBe("c1");
    expect(drops[0].breed).toBe("Leghorn");
  });
});