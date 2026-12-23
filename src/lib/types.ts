export const enum Actions {
    MEDIA = "media",
    EDIT = "edit",
    DELETE = "delete",
    GROUP_EDIT = "group_edit",
    INVALID = "invalid",
}

export interface AttachmentInfo {
    kind: "image" | "video" | "audio" | "sticker" | "document" | "omitted" | "unknown";
    fileName?: string;
    isOmitted: boolean;
}

export interface RawMessage {
    dateParts: [number, number, number];
    time: [number, number, number];
    author: string;
    content: string;
    actions: Actions[];
    isSystem: boolean;
    hasAttachment?: boolean;
}

export interface DatedCount {
    date: string | null; // ISO string for safe JSON storage
    count: number;
}

export interface ConversationSpan {
    start: string | null;
    end: string | null;
    messageCount: number;
}

export interface ChatStats {
    scope: string; // e.g. "total" or "2026"
    messagesPerAuthor: Record<string, number>;
    actionsPerAuthor: Record<string, Partial<Record<Actions, number>>>;
    messageLengthPerAuthor: Record<string, number>;
    punctuationPerAuthor: Record<string, number>;
    initialCapsPerAuthor: Record<string, number>;
    weirdCapsPerAuthor: Record<string, number>;
    longestMessagePerAuthor: Record<string, DatedCount>;
    authorActivityByHour: Record<string, Record<number, number>>;
    authorActivityByDay: Record<string, Record<number, number>>;
    activityByHour: Record<number, number>;
    activityByDay: Record<number, number>;
    activityByMonth: Record<number, number>;
    mostMessagesDay: DatedCount;
    streak: DatedCount;
    activeDaysPerYear: Record<number, number>;
    longestConversation: ConversationSpan;
    firstChatsPerAuthor: Record<string, number>;
    doubleTextingPerAuthor: Record<string, Record<number, number>>;
    longestAuthorChain: Record<string, DatedCount>;
    replySpeedsMs: Record<string, Record<string, number[]>>;
    conversationPairs: Record<string, Record<string, number>>;
    totalWords: Record<string, number>;
    totalEmojis: Record<string, number>;
    wordsPerAuthor: Record<string, Record<string, number>>;
    emojisPerAuthor: Record<string, Record<string, number>>;
}

export function createEmptyStats(scope: string): ChatStats {
    const hours: Record<number, number> = {};
    const days: Record<number, number> = {};
    const months: Record<number, number> = {};

    for (let h = 0; h < 24; h++) hours[h] = 0;
    for (let d = 0; d < 7; d++) days[d] = 0;
    for (let m = 0; m < 12; m++) months[m] = 0;

    return {
        scope,
        messagesPerAuthor: {},
        actionsPerAuthor: {},
        messageLengthPerAuthor: {},
        punctuationPerAuthor: {},
        initialCapsPerAuthor: {},
        weirdCapsPerAuthor: {},
        longestMessagePerAuthor: {},
        authorActivityByHour: {},
        authorActivityByDay: {},
        activityByHour: hours,
        activityByDay: days,
        activityByMonth: months,
        mostMessagesDay: { date: null, count: 0 },
        streak: { date: null, count: 0 },
        activeDaysPerYear: {},
        longestConversation: { start: null, end: null, messageCount: 0 },
        firstChatsPerAuthor: {},
        doubleTextingPerAuthor: {},
        longestAuthorChain: {},
        replySpeedsMs: {},
        conversationPairs: {},
        totalWords: {},
        totalEmojis: {},
        wordsPerAuthor: {},
        emojisPerAuthor: {}
    };
}

export interface AnalysisReport {
    total: ChatStats;
    byYear: Record<number, ChatStats>;
    unparsedLines: string[];
}
