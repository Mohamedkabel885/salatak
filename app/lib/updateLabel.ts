// How far the update has got, said in a way that can never be wrong: a percentage needs a real
// denominator, and without one the size that has arrived is shown instead.
export type UpdateProgress = {
    stage: 'downloading' | 'paused' | 'restarted' | 'checking' | 'installing';
    /** 0..1, or null while the size is still unknown. */
    fraction: number | null;
    /** How much has arrived, and how big the file is when the answer said. */
    bytes: number;
    total: number;
};

/**
 * The percentage to show. The total comes from the response's own length (or from the size the
 * site published), and the part done comes from the bytes that actually arrived. Until a total is
 * known the answer is 0, which is true and reads as "starting"; a fraction that is not a real
 * number is treated the same way, so the row can never print NaN.
 */
export function progressLabel(progress: UpdateProgress | null | undefined): { pct: number; known: boolean } {
    const bytes = Number(progress?.bytes);
    const total = Number(progress?.total);
    if (Number.isFinite(total) && total > 0 && Number.isFinite(bytes) && bytes >= 0) {
        return { pct: Math.max(0, Math.min(100, Math.round((bytes / total) * 100))), known: true };
    }
    return { pct: 0, known: false };
}
