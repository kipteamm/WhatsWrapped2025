const ATTACHMENT_EXT =
    /\.(?:pdf|png|jpe?g|webp|gif|heic|mp4|mov|avi|mkv|mp3|ogg|opus|wav|m4a|docx?|xlsx?|pptx?|zip|rar|7z|csv|txt)\b/i;

const OMITTED_PHRASES = [
    /\b(?:media|document|image|photo|video|audio|sticker|gif)\s+omitted\b/i,
    /\b(?:document|bestand|afbeelding|foto|video|audio|sticker)\s+weggelaten\b/i,
    /\b\d+\s+(?:pagina(?:'?s)?|pages?|bytes?|kb|mb|gb)\b/i,
];


export function isAttachment(content: string): boolean {
    const trimmed = content.trim();
    const isOmitted = OMITTED_PHRASES.some((re) => re.test(trimmed));

    if (isOmitted)
        return true;

    // Matches WhatsApp's "<file> • <meta>" export format across languages
    if (/^[^\n]{1,180}\s•\s[^\n]+$/.test(trimmed) && ATTACHMENT_EXT.test(trimmed))
        return true;

    // Fallback to extension cehcking -> people rarely talk about files WITH
    // their extension so the few incorrect flags are not a problem
    if (ATTACHMENT_EXT.test(trimmed))
        return true;

    return false;
}
