const SYSTEM_HINTS = [
    /end-to-end encrypted/i,
    /end-to-end versleuteld/i,
    /messages and calls are/i,
    /berichten en oproepen/i,
    /changed the subject/i,
    /added |removed |left$/i,
];


export function isSystem(text: string): boolean {
    return SYSTEM_HINTS.some((re) => re.test(text));
}
