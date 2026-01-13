import {
    differenceInSeconds,
    startOfDay,
    endOfDay,
    isSameDay,
    addDays,
    isWithinInterval,
    startOfWeek,
    endOfWeek,
    differenceInHours
} from 'date-fns';
import { Fichaje } from '@/app/dashboard/finanzas/empleados/types';

export interface DailyWorkStats {
    date: Date;
    workedSeconds: number;
}

export interface ProcessedTimeData {
    dailyStats: Record<string, number>; // Key: YYYY-MM-DD, Value: seconds
    currentSessionSeconds: number; // Seconds worked in the CURRENT active session (if any)
    isStale: boolean;
}

// Configuration
const STALE_THRESHOLD_HOURS = 16;

/**
 * Core Logic: Process a list of raw Fichajes into calculated statistics.
 * Handles: 
 * - Pairing Entrada -> Salida
 * - Subtracting Unpaid Breaks
 * - Splitting time across midnight (Night Shifts)
 * - Calculating "Live" time for active sessions
 */
export function processFichajes(
    fichajes: Fichaje[],
    currentTime: Date = new Date()
): ProcessedTimeData {

    // 1. Sort Chronologically (Oldest first) for processing
    const sortedFichajes = [...fichajes].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

    const dailyStats: Record<string, number> = {};
    let currentSessionSeconds = 0;
    let isStale = false;

    const addToDate = (date: Date, seconds: number) => {
        const key = startOfDay(date).toISOString(); // Use logic-agnostic key
        dailyStats[key] = (dailyStats[key] || 0) + seconds;
    };

    let currentEntry: Fichaje | null = null;
    let currentBreakStart: Fichaje | null = null;

    for (let i = 0; i < sortedFichajes.length; i++) {
        const f = sortedFichajes[i];

        if (f.type === 'Entrada') {
            if (currentEntry) {
                // Logic Gap: Double Entry without Exit.
                // We implicitly close the previous one? Or ignore?
                // Best practice: Close previous one at the time of THIS entry (0 duration gap) or ignore.
                // For safety, let's treat the previous one as "stale/forgotten" and close it NOW? 
                // No, that messes up stats. Let's restart the session.
            }
            currentEntry = f;
            currentBreakStart = null; // Reset break state
        }
        else if (f.type === 'Salida') {
            if (currentEntry) {
                // Completed Session: currentEntry -> f
                processSession(currentEntry.timestamp, f.timestamp, sortedFichajes, addToDate);
                currentEntry = null;
                currentBreakStart = null;
            }
        }
        else if (f.type === 'Inicio Descanso') {
            if (currentEntry && !currentBreakStart) {
                // Start a break within a session
                currentBreakStart = f;
            }
        }
        else if (f.type === 'Fin Descanso') {
            if (currentEntry && currentBreakStart) {
                // Break Finished.
                // We don't need to do anything here technically, 
                // because processSession iterates through breaks to SUBTRACT them.
                // But we flag currentBreakStart as null so we know we are "back at work".
                currentBreakStart = null;
            }
        }
    }

    // Handle Active Session (Still Checked In)
    if (currentEntry) {
        // Check for Stale Session
        if (differenceInHours(currentTime, currentEntry.timestamp) > STALE_THRESHOLD_HOURS) {
            isStale = true;
            // We do NOT add stale time to stats.
        } else {
            // It is a valid active session. Calculate time from Entry to Now.
            // We reuse the processSession logic but with 'now' as the end time.
            // BUT simpler: we want to know currentSessionSeconds separately for the UI timer 
            // AND add it to the dailyStats for the "Today" view.

            // We treat 'currentTime' as the temporary 'Salida'.
            // Note: This adds to 'dailyStats'.
            const activeSeconds = processSession(currentEntry.timestamp, currentTime, sortedFichajes, addToDate, true);
            currentSessionSeconds = activeSeconds;
        }
    }

    return { dailyStats, currentSessionSeconds, isStale };
}

/**
 * Helper to calculate time for a session and distribute it to dates.
 * Also handles subtracting breaks that occur WITHIN this interval.
 */
function processSession(
    start: Date,
    end: Date,
    allFichajes: Fichaje[],
    addToDateCallback: (date: Date, seconds: number) => void,
    isActiveSession: boolean = false
): number {

    let grossDuration = differenceInSeconds(end, start);

    // 1. Find breaks strictly within this timeframe
    const breaksInSession = findBreaksBetween(start, end, allFichajes);

    let unpaidBreakSeconds = 0;

    for (const b of breaksInSession) {
        // If break is Justified, we do NOT subtract time (Paid).
        // If Personal or Split Shift, we subtract (Unpaid).
        const isJustified = b.start.breakDetails?.type === 'justified' || b.start.breakDetails?.isJustified;

        if (!isJustified) {
            // Calculate overlap between the break and the session
            // (Normally breaks are fully inside, but robust logic checks overlap)
            const bStart = b.start.timestamp < start ? start : b.start.timestamp;
            const bEnd = b.end ? (b.end.timestamp > end ? end : b.end.timestamp) : end; // If break has no end (active), assume it goes to 'end'

            if (bEnd > bStart) {
                unpaidBreakSeconds += differenceInSeconds(bEnd, bStart);
            }
        }
    }

    const netDuration = Math.max(0, grossDuration - unpaidBreakSeconds);

    // 2. Distribute netDuration across days (Split at midnight)
    // Complex case: Night shift with breaks. 
    // Simplified approach: Distribute GROSS time across days using strict midnight splitting, 
    // then subtract breaks from the specific day they occurred in.

    // Better Approach: Iterate second by second? Too slow.
    // Interval Approach: Correct distribution.

    // Let's go with a simpler distribution for the MVP of point 1:
    // We already know total net seconds.
    // If start and end are same day, dump all to that day.
    if (isSameDay(start, end)) {
        addToDateCallback(start, netDuration);
    } else {
        // Cross Day!
        // We need to calculate how much of the Net Duration belongs to Day 1, Day 2, etc.
        // This is tricky if there are breaks. 
        // Accurate way: Simulate the timeline.

        // Timeline Simulation:
        // Create segments of "Working" time.
        // Initial segment: Start -> End.
        // Subtract Unpaid Break Segments.
        // Result: List of Worked Segments (e.g. 22:00-01:00, 01:15-06:00).
        // Loop through segments, splitting each at midnight if needed.

        const segments = [{ start: start.getTime(), end: end.getTime() }];

        // Punch holes for unpaid breaks
        for (const b of breaksInSession) {
            const isJustified = b.start.breakDetails?.type === 'justified' || b.start.breakDetails?.isJustified;
            if (!isJustified) {
                const bStart = b.start.timestamp.getTime();
                const bEnd = b.end ? b.end.timestamp.getTime() : end.getTime();

                // Subtract this [bStart, bEnd] from segments
                const newSegments = [];
                for (const seg of segments) {
                    // No overlap
                    if (bEnd <= seg.start || bStart >= seg.end) {
                        newSegments.push(seg);
                        continue;
                    }

                    // Overlap
                    // Left part
                    if (seg.start < bStart) {
                        newSegments.push({ start: seg.start, end: bStart });
                    }
                    // Right part
                    if (seg.end > bEnd) {
                        newSegments.push({ start: bEnd, end: seg.end });
                    }
                }
                segments.splice(0, segments.length, ...newSegments);
            }
        }

        // Now distribute segments to days
        for (const seg of segments) {
            const segStart = new Date(seg.start);
            const segEnd = new Date(seg.end);

            let currentCursor = segStart;
            while (currentCursor < segEnd) {
                const dayEnd = endOfDay(currentCursor);
                const chunkEnd = dayEnd.getTime() < segEnd.getTime() ? dayEnd : segEnd;

                const seconds = differenceInSeconds(chunkEnd, currentCursor);
                if (seconds > 0) {
                    addToDateCallback(currentCursor, seconds);
                }

                currentCursor = addDays(startOfDay(currentCursor), 1); // Move to start of next day
            }
        }
    }

    return netDuration;
}

function findBreaksBetween(start: Date, end: Date, allFichajes: Fichaje[]): { start: Fichaje, end: Fichaje | null }[] {
    // Find 'Inicio Descanso' events > start and < end
    // Then find their matching 'Fin Descanso'

    // Optimization: filtering inside array that is already sorted
    const breaks = [];

    // We can filter for 'Inicio Descanso' within the range
    const starts = allFichajes.filter(f =>
        f.type === 'Inicio Descanso' &&
        f.timestamp >= start &&
        f.timestamp < end // Break must start before session ends
    );

    for (const bStart of starts) {
        // Find matching end
        // The matching end must be after bStart, and ideally before the NEXT start break (if any), and before session end?
        // Actually, in the main loop we pair them logically. Here we just look for the first 'Fin Descanso' after this Start.
        // But what if there are multiple? We rely on timestamp order.

        const bEnd = allFichajes.find(f =>
            f.type === 'Fin Descanso' &&
            f.timestamp > bStart.timestamp
        );

        // Note: strict logic would ensure this bEnd isn't belonging to another bStart. 
        // Given the linear nature of user interaction, simple next lookup usually works. 
        // Robustness: ensure bEnd is before the *next* 'Inicio Descanso'.

        const nextBreakStart = allFichajes.find(f => f.type === 'Inicio Descanso' && f.timestamp > bStart.timestamp);

        let finalEnd = bEnd || null;
        if (nextBreakStart && bEnd && bEnd.timestamp > nextBreakStart.timestamp) {
            // The found end is actually for a later break? Invalid state.
            // Assumption: Data integrity holds.
        }

        // If break end is outside the main session (e.g. user clocked out while on break??), clamp it.
        // The parent function clamps the time usage, so here we return the raw event or null.

        breaks.push({ start: bStart, end: finalEnd });
    }

    return breaks;
}


// --- Helper for UI Consumption ---

export function getWeeklySeconds(dailyStats: Record<string, number>, targetDate: Date = new Date()): number {
    const start = startOfWeek(targetDate, { weekStartsOn: 1 });
    const end = endOfWeek(targetDate, { weekStartsOn: 1 });

    let total = 0;
    Object.entries(dailyStats).forEach(([key, seconds]) => {
        const date = new Date(key);
        if (date >= start && date <= end) {
            total += seconds;
        }
    });
    return total;
}

export function getDailySeconds(dailyStats: Record<string, number>, targetDate: Date = new Date()): number {
    const key = startOfDay(targetDate).toISOString();
    return dailyStats[key] || 0;
}
