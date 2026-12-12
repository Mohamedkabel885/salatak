const DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

// Only the digits move: a colon, a dot or a slash in a clock or a size stays as it is.
export function arabicNumber(value: number | string) {
    return String(value)
        .split('')
        .map((ch) => (/[0-9]/.test(ch) ? DIGITS[Number(ch)] : ch))
        .join('');
}

// Arabic counts four ways, not two: one, two, a few (3–10) and many (11 and up). A label written
// once as a plural reads wrong the moment the count is one, so the caller passes all four forms.
export function arabicCount(count: number, forms: { one: string; two: string; few: string; many: string }) {
    if (count === 1) return forms.one;
    if (count === 2) return forms.two;
    if (count >= 3 && count <= 10) return forms.few;
    return forms.many;
}
