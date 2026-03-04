import React, { useState, useEffect, useCallback, useRef } from 'react';

/**
 * Persist state to localStorage, scoped by userId and/or accountId.
 * Safe against infinite re-renders from object defaultValues.
 */
export function useStickyState<T>(
    defaultValue: T,
    key: string,
    userId?: string | null,
    accountId?: string | null
): [T, React.Dispatch<React.SetStateAction<T>>] {

    const getStorageKey = useCallback(() => {
        if (userId && accountId) return `${key}_${userId}_${accountId}`;
        if (userId) return `${key}_${userId}`;
        return key;
    }, [key, userId, accountId]);

    const defaultRef = useRef(defaultValue);

    const [value, setValue] = useState<T>(() => {
        try {
            const raw = window.localStorage.getItem(getStorageKey());
            return raw !== null ? (JSON.parse(raw) as T) : defaultRef.current;
        } catch {
            return defaultRef.current;
        }
    });

    // Re-load when the user/account scope changes
    const prevScopeRef = useRef({ userId, accountId });
    useEffect(() => {
        const prev = prevScopeRef.current;
        if (prev.userId === userId && prev.accountId === accountId) return;
        prevScopeRef.current = { userId, accountId };
        try {
            const raw = window.localStorage.getItem(getStorageKey());
            setValue(raw !== null ? (JSON.parse(raw) as T) : defaultRef.current);
        } catch {
            setValue(defaultRef.current);
        }
    }, [userId, accountId, getStorageKey]);

    // Persist on value change
    useEffect(() => {
        try {
            window.localStorage.setItem(getStorageKey(), JSON.stringify(value));
        } catch {
            // Storage quota exceeded — silently ignore
        }
    }, [value, getStorageKey]);

    return [value, setValue];
}

/** 
 * Yearly bucket key helper — returns the localStorage key for a yearly bucket.
 * Useful for reading/writing year-level trade analytics outside of useStickyState.
 */
export function getYearBucketKey(userId: string | null | undefined, accountId: string | null | undefined, year: number): string {
    const base = `yearBucket_${year}`;
    if (userId && accountId) return `${base}_${userId}_${accountId}`;
    if (userId) return `${base}_${userId}`;
    return base;
}
