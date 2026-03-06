import * as crypto from "crypto";
import type { EggEntry, DateRange, CoopId } from "./types.js";

/** Internal storage type with generated identifier. */
interface StoredEntry extends EggEntry {
  readonly id: string;
}

/** Filtering criteria for querying egg entries. */
export interface QueryOptions {
  /** Filter by specific coop identifier. */
  readonly coopId?: string;
  /** Filter by specific breed identifier. */
  readonly breed?: string;
  /** Filter by inclusive date range. */
  readonly dateRange?: DateRange;
}

/** Stateful egg production tracker with in-memory storage. */
export interface Tracker {
  /**
   * Record a new daily egg count with validation.
   * @param entry - The egg production data to store
   * @returns Generated UUID identifier for the stored record
   * @throws {RangeError} If egg count is negative
   * @throws {TypeError} If coopId or breed is empty/whitespace
   * @throws {SyntaxError} If date is not valid YYYY-MM-DD format
   * @example
   * const id = tracker.addEntry({
   *   date: "2024-03-15",
   *   coopId: "coop-a",
   *   breed: "Rhode Island Red",
   *   count: 6
   * });
   */
  addEntry(entry: EggEntry): string;

  /**
   * Delete an entry by its unique identifier.
   * @param id - The UUID returned by addEntry
   * @returns True if entry existed and was removed, false otherwise
   */
  removeEntry(id: string): boolean;

  /**
   * Retrieve entries matching the specified filters.
   * @param options - Optional filters for coop, breed, or date window
   * @returns Array of matching entries sorted by date descending
   */
  getEntries(options?: QueryOptions): readonly EggEntry[];

  /**
   * Extract all unique coop identifiers from stored entries.
   * @returns Array of distinct coop IDs as branded types
   */
  getCoops(): readonly CoopId[];
}

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function validateIsoDate(date: string): void {
  if (!ISO_DATE_REGEX.test(date)) {
    throw new SyntaxError(`Invalid date format "${date}". Expected YYYY-MM-DD`);
  }
  const d = new Date(date);
  if (isNaN(d.getTime())) {
    throw new SyntaxError(`Invalid calendar date: "${date}"`);
  }
}

function validateEntry(entry: EggEntry): void {
  if (!Number.isInteger(entry.count) || entry.count < 0) {
    throw new RangeError(`Egg count must be non-negative integer: ${entry.count}`);
  }
  if (typeof entry.coopId !== "string" || entry.coopId.trim().length === 0) {
    throw new TypeError("coopId must be a non-empty string");
  }
  if (typeof entry.breed !== "string" || entry.breed.trim().length === 0) {
    throw new TypeError("breed must be a non-empty string");
  }
  validateIsoDate(entry.date);
}

function matchesFilters(entry: StoredEntry, opts?: QueryOptions): boolean {
  if (!opts) return true;
  if (opts.coopId && entry.coopId !== opts.coopId) return false;
  if (opts.breed && entry.breed !== opts.breed) return false;
  if (opts.dateRange) {
    const { startDate, endDate } = opts.dateRange;
    if (entry.date < startDate || entry.date > endDate) return false;
  }
  return true;
}

/**
 * Factory function to create a new in-memory egg tracker instance.
 * @returns Tracker object with isolated storage
 * @example
 * const tracker = createTracker();
 * tracker.addEntry({ date: "2024-01-01", coopId: "main", breed: "Leghorn", count: 4 });
 * const allEntries = tracker.getEntries();
 */
export function createTracker(): Tracker {
  const storage = new Map<string, StoredEntry>();

  return {
    addEntry(entry: EggEntry): string {
      validateEntry(entry);
      const id = crypto.randomUUID();
      const record: StoredEntry = { ...entry, id };
      storage.set(id, record);
      return id;
    },

    removeEntry(id: string): boolean {
      return storage.delete(id);
    },

    getEntries(options?: QueryOptions): readonly EggEntry[] {
      const results: EggEntry[] = [];
      for (const [, record] of storage) {
        if (matchesFilters(record, options)) {
          results.push(record);
        }
      }
      return results.sort((a, b) => b.date.localeCompare(a.date));
    },

    getCoops(): readonly CoopId[] {
      const uniqueCoops = new Set<string>();
      for (const entry of storage.values()) {
        uniqueCoops.add(entry.coopId);
      }
      return Array.from(uniqueCoops).map(id => id as CoopId);
    },
  } satisfies Tracker;
}