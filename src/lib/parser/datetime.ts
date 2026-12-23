import type { RawMessage } from "../types";


export const NBSP_SPACE = /[\u00a0\u202f]/g;


export function parseDateParts(dateStr: string): [number, number, number] | null {
    const parts = dateStr.split(/[-/.]/).map((n) => Number.parseInt(n, 10));
    if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
    return [parts[0], parts[1], parts[2]];
}

export function parseTimeParts(timeStr: string): [number, number, number] | null {
    const normalized = timeStr.replace(NBSP_SPACE, " ").trim();
    const match = normalized.match(/^(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?(?:\s*(AM|PM))?$/i);
    if (!match) return null;

    let hours = Number.parseInt(match[1], 10);
    const minutes = Number.parseInt(match[2], 10);
    const seconds = match[3] ? Number.parseInt(match[3], 10) : 0;
    const meridiem = match[4]?.toUpperCase();

    if (meridiem === "AM") {
        hours = hours === 12 ? 0 : hours;
    }
    if (meridiem === "PM" && hours < 12) {
        hours += 12;
    }

    return [ hours, minutes, seconds ];
}


function getUniqueDateTriplets(messages: RawMessage[]): [number, number, number][] {
    const unique = new Map<string, [number, number, number]>();

    for (const message of messages) {
        const [date_0, date_1, date_2] = message.dateParts;
        const key = `${date_0}-${date_1}-${date_2}`;
        
        if (unique.has(key)) continue;
        unique.set(key, message.dateParts);
    }

    return [...unique.values()];
}


export function determineFormat(messages: RawMessage[]): number[] {
    const dates = getUniqueDateTriplets(messages);

    const formats = [
        [0,1,2], [0,2,1],
        [1,0,2], [1,2,0],
        [2,0,1], [2,1,0]
    ];

    function isValid(day: number, month: number, year: number) {
        if (month < 1 || month > 12) return false;
        if (day < 1 || day > 31) return false;
        if (year < 0) return false;
        if (year < 100) return true;
        if (year >= 1000) return true; 
        return false;
    }

    const scores = formats.map(([d, m, y]) => {
        let score = 0;
        for (const date of dates) {
            const dd = date[d];
            const mm = date[m];
            const yy = date[y];
            if (isValid(dd, mm, yy)) score++;
        }
        return score;
    });

    const maxScore = Math.max(...scores);
    const bestIndex = scores.indexOf(maxScore);
    return formats[bestIndex];
}
