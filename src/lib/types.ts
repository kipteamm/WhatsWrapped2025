 interface AttachmentInfo {
    kind: "image" | "video" | "audio" | "sticker" | "document" | "omitted" | "unknown";
    fileName?: string;
    isOmitted: boolean;
}


interface RawMessage {
    dateParts: [number, number, number];
    time: [number, number, number];
    author: string;
    content: string;
    //@ts-expect-error
    actions: Actions[];
    isSystem: boolean;
}


interface Data {
    // Messages per author
    mpa: Record<string, number>,
    // Actions per author [Sent media, Edited message, Deleted message, Edited group]
    // @ts-expect-error
    apa: Record<string, Record<Actions, number>>,
    // Message length per author (used to determine author age)
    mla: Record<string, number>,
    // Punctiation use per author (used to determine author age)
    ppa: Record<string, number>,
    // Initial capital per author (used to determine author age)
    ica: Record<string, number>,
    // Messages with weird caps per author (used to determine author age)
    wca: Record<string, number>,
    // Longest message per author
    lpa: Record<string, [Date, number]>,
    // Author activity per hour
    ahs: Record<string, Record<number, number>>,
    // Author activity per day
    ads: Record<string, Record<number, number>>,
    // Activity per hour 
    hrs: Record<number, number>,
    // Activity per day 
    dys: Record<number, number>,
    // Activity per month
    mts: Record<number, number>,
    // Most messages day
    mmd: [Date, number],
    // Streak start date and length
    str: [Date, number],
    // Days per year
    dpy: Record<number, number>,
    // Longest conversation ever (according to me)
    lce: [Date, Date, number],
    // First chats per person
    fca: Record<string, number>,
    // Double texting metric
    dtm: Record<string, Record<number, number>>,
    // Longest unbroken chain of per author messages
    lur: Record<string, [Date, number]>,
    // Reply speed per author in accordance to another author [GROUP]
    rsa: Record<string, Record<string, number[]>>,
    // Top conversational pairs [GROUP]
    tcp: Record<string, Record<string, number>>,
    // Total word usage
    twu: Record<string, number>,
    // Total emoji usage
    teu: Record<string, number>,
    // Word usage per person
    wua: Record<string, Record<string, number>>,
    // Emoji usage per person
    eua: Record<string, Record<string, number>>,
    deb: string[] // DEBUG
}

