export function createTtlCache({ ttlMs = 0, maxSize = 200, now = () => Date.now() } = {}) {
    const entries = new Map()
    return {
        get(key) {
            const entry = entries.get(key)
            if (!entry) return undefined
            if (entry.expiresAt <= now()) { entries.delete(key); return undefined }
            entries.delete(key); entries.set(key, entry)
            return entry.value
        },
        set(key, value) {
            if (ttlMs <= 0) return value
            entries.delete(key)
            entries.set(key, { value, expiresAt: now() + ttlMs })
            while (entries.size > Math.max(1, maxSize)) entries.delete(entries.keys().next().value)
            return value
        },
        get size() { return entries.size },
        clear() { entries.clear() }
    }
}
