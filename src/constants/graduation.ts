const now = new Date()

/** Year of the coming graduation. From August on it is the next calendar year */
export const GRADUATION_YEAR = now.getFullYear() + (now.getMonth() >= 7 ? 1 : 0)
