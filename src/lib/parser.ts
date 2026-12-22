import { analyzeMessage, finalizeAnalysis } from "./analyzer";
import { isAttachment } from "./parser/attachments";
import { extractActions } from "./parser/classification";
import { determineFormat, NBSP_SPACE, parseDateParts, parseTimeParts } from "./parser/datetime";
import { isSystem } from "./parser/system";


export interface ParseResult {
    messages: RawMessage[];
    unparsedLines: string[];
}

const LINE_SPLIT = /\r\n|\r|\n/;
const BIDI_MARKS = /[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g;

const HEADER_PREFIX =
    /^\[?(\d{1,4}[-/.]\d{1,2}[-/.]\d{1,4}),?\s+(\d{1,2}[:.]\d{2}(?:[:.]\d{2})?(?:\s*(?:AM|PM|am|pm))?)\]?\s*[-–—]?\s*/;


function cleanLine(raw: string): string {
    return raw
        .replace(/^\uFEFF/, "")
        .replace(BIDI_MARKS, "")
        .replace(NBSP_SPACE, " ")
        .trim();
}


function extractRawMessages(raw: string): ParseResult {
    const lines = raw.split(LINE_SPLIT);
    const messages: RawMessage[] = [];
    const unparsedLines: string[] = [];

    for (const rawLine of lines) {
        const line = cleanLine(rawLine);
        if (!line) continue;

        const headerMatch = line.match(HEADER_PREFIX);
        if (!headerMatch) {
            const last = messages.at(-1);
            if (!last) {
                unparsedLines.push(line);
                continue;
            }
            last.content = `${last.content}\n${line}`;
            continue;
        }

        const dateParts = parseDateParts(headerMatch[1]);
        if (!dateParts) {
            unparsedLines.push(line);
            continue;
        }

        const timeParts = parseTimeParts(headerMatch[2]);
        if (!timeParts) {
            unparsedLines.push(line);
            continue;
        }

        const rest = line.slice(headerMatch[0].length).trim();
        const colonIdx = rest.indexOf(":");
        const hasAuthor = colonIdx > 0 && colonIdx < 80 && !isSystem(rest);

        if (!hasAuthor) {
            messages.push({
                dateParts,
                time: timeParts,
                author: ":WhatsApp:",
                content: rest,
                actions: [],
                isSystem: true,
            });
            continue;
        }

        const author = rest.slice(0, colonIdx).trim();
        const content = rest.slice(colonIdx + 1).trim();
        const system = isSystem(content);
        const attachment = isAttachment(rest);
        const { actions, unparsedMarkers } = extractActions(content, system, attachment)

        messages.push({
            dateParts,
            time: timeParts,
            author: system ? ":WhatsApp:" : author,
            content,
            actions,
            isSystem: system,
        });

        unparsedLines.push(...unparsedMarkers);
    }

    return { messages, unparsedLines };
}


export function parseMessages(raw: string): void {
    const { messages, unparsedLines } = extractRawMessages(raw);
    const [dayIndex, monthIndex, yearIndex] = determineFormat(messages);

    let data: Data = {
        mpa: {}, apa: {}, mla: {}, ppa: {}, ica: {}, wca: {}, lpa: {}, ahs: {}, ads: {}, hrs: {0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0, 10: 0, 11: 0, 12: 0, 13: 0, 14: 0, 15: 0, 16: 0, 17: 0, 18: 0, 19: 0, 20: 0, 21: 0, 22: 0, 23: 0}, dys: {0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0}, mts: {0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0, 10: 0, 11: 0}, 
        //@ts-ignore
        mmd: [null, 0],
        //@ts-ignore
        str: [null, 0],
        dpy: {}, 
        //@ts-ignore
        lce: [null, null, 0],
        fca: {}, dtm: {}, lur: {}, rsa: {}, tcp: {}, twu: {}, teu: {}, wua: {}, eua: {}
    };

    for (const message of messages) {
        const rawYear = message.dateParts[yearIndex];
        // Some whatsapp exports have their year short (e.g. (20)26)
        const year = rawYear < 2000 ? rawYear + 2000 : rawYear;
        const month = message.dateParts[monthIndex] - 1;
        const day = message.dateParts[dayIndex];

        analyzeMessage(message, new Date(
            year,
            month,
            day, 
            message.time[0],
            message.time[1],
            message.time[2],
        ), data);
    }

    finalizeAnalysis(data);

    const debug = document.getElementById("debug")!;
    debug.innerHTML = `
        Total messages: ${Object.values(data.mpa).reduce((a, b) => a + b, 0)}<br>
        Streak: ${data.str[1]} <br>
        <br>
        Could not parse: <br>
        ${unparsedLines.join("<br>")}
        ${data.deb.join("<br>")}
    `;

    localStorage.setItem("data", JSON.stringify(data));
    console.log(data.mpa, Object.values(data.mpa));
    console.log(messages);

    return;

    if (Object.values(data.mpa).length > 2)
        // g(roup)
        window.location.href = "/g";
    else
        // r(egular)
        window.location.href = "/r";
}
