import type { AnalyzerModule, AnalyzerContext } from "../module";
import { type RawMessage, Actions, type ChatStats } from "../../types";


const DOUBLE_TEXT_THRESHOLD_MS = 20 * 60 * 1000;
const CONVERSATION_GAP_MS = 60 * 60 * 1000;


function sameDay(a: Date, b: Date): boolean {
    return (
        a.getFullYear() === b.getFullYear() &&
        a.getMonth() === b.getMonth() &&
        a.getDate() === b.getDate()
    );
}


export class TimelineMetricsModule implements AnalyzerModule {
    readonly name = "timeline";

    private lastProcessed: Date | null = null;
    private currentDayCount = 0;
    private streakStart: Date | null = null;
    private streakCount = 0;
    private conversationStart: Date | null = null;
    private conversationCount = 0;
    private lastAuthor: string | null = null;
    private currentChain = 0;
    private doubleTexts = 1;

    onMessage(message: RawMessage, { date, stats }: AnalyzerContext): void {
        if (message.isSystem) return;

        const author = message.author;
        const iso = date.toISOString();

        if (!this.lastProcessed || !sameDay(this.lastProcessed, date)) {
            if (this.lastProcessed && this.currentDayCount > stats.mostMessagesDay.count) {
                stats.mostMessagesDay = {
                    date: this.lastProcessed.toISOString(),
                    count: this.currentDayCount,
                };
            }
            this.currentDayCount = 0;

            const year = date.getFullYear();
            stats.activeDaysPerYear[year] = (stats.activeDaysPerYear[year] ?? 0) + 1;

            if (!this.lastProcessed) {
                this.streakStart = date;
                this.streakCount = 1;
                // return;
            } else {
                const expectedNext = new Date(this.lastProcessed);
                expectedNext.setDate(expectedNext.getDate() + 1);
    
                if (!sameDay(expectedNext, date)) {
                    if (this.streakCount > stats.streak.count) {
                        stats.streak = {
                            date: this.streakStart?.toISOString() ?? null,
                            count: this.streakCount,
                        };
                    }
                    this.streakStart = date;
                    this.streakCount = 1;
                } else {
                    this.streakCount++;
                }
            }

        }

        const timeDiff = this.lastProcessed ? date.getTime() - this.lastProcessed.getTime() : 0;

        if (!this.conversationStart) 
            this.conversationStart = date;

        if (this.lastProcessed && timeDiff > CONVERSATION_GAP_MS) {
            if (this.conversationCount > stats.longestConversation.messageCount) {
                stats.longestConversation = {
                    start: this.conversationStart.toISOString(),
                    end: this.lastProcessed.toISOString(),
                    messageCount: this.conversationCount,
                };
            }
            this.conversationStart = date;
            this.conversationCount = 0;
            stats.firstChatsPerAuthor[author] = (stats.firstChatsPerAuthor[author] ?? 0) + 1;
        }

        if (this.lastAuthor && this.lastAuthor !== author) {
            const prevBest = stats.longestAuthorChain[this.lastAuthor]?.count ?? 0;
            if (this.currentChain > prevBest) {
                stats.longestAuthorChain[this.lastAuthor] = {
                    date: this.lastProcessed?.toISOString() ?? iso,
                    count: this.currentChain,
                };
            }

            if (this.doubleTexts > 1) {
                stats.doubleTextingPerAuthor[author] ??= {};
                stats.doubleTextingPerAuthor[author][this.doubleTexts] =
                    (stats.doubleTextingPerAuthor[author][this.doubleTexts] ?? 0) + 1;
            }

            this.currentChain = 0;
            this.doubleTexts = 1;

            stats.replySpeedsMs[author] ??= {};
            stats.replySpeedsMs[author][this.lastAuthor] ??= [];
            stats.replySpeedsMs[author][this.lastAuthor].push(Math.abs(timeDiff));

            stats.conversationPairs[author] ??= {};
            stats.conversationPairs[author][this.lastAuthor] =
                (stats.conversationPairs[author][this.lastAuthor] ?? 0) + 1;
        }

        if (!this.lastAuthor || this.lastAuthor !== author) {
            this.lastAuthor = author;
            this.currentChain = 1;
        } else {
            this.currentChain++;
            if (this.lastProcessed && timeDiff > DOUBLE_TEXT_THRESHOLD_MS && sameDay(this.lastProcessed, date)) {
                this.doubleTexts++;
            }
        }

        this.lastProcessed = date;
        this.conversationCount++;
        this.currentDayCount++;

        stats.messagesPerAuthor[author] = (stats.messagesPerAuthor[author] ?? 0) + 1;

        const hour = date.getHours();
        const day = date.getDay();
        const month = date.getMonth();

        stats.activityByHour[hour] = (stats.activityByHour[hour] ?? 0) + 1;
        stats.activityByDay[day] = (stats.activityByDay[day] ?? 0) + 1;
        stats.activityByMonth[month] = (stats.activityByMonth[month] ?? 0) + 1;

        stats.authorActivityByHour[author] ??= {};
        stats.authorActivityByHour[author][hour] = (stats.authorActivityByHour[author][hour] ?? 0) + 1;

        stats.authorActivityByDay[author] ??= {};
        stats.authorActivityByDay[author][day] = (stats.authorActivityByDay[author][day] ?? 0) + 1;

        const hasNonMediaAction = message.actions.some((a) => a !== Actions.MEDIA);
        if (!hasNonMediaAction) return;

        this.currentDayCount = Math.max(0, this.currentDayCount - 1);
        this.currentChain = Math.max(0, this.currentChain - 1);
    }

    onFinalize(stats: ChatStats): void {
        if (this.lastProcessed && this.currentDayCount > stats.mostMessagesDay.count) {
            stats.mostMessagesDay = {
                date: this.lastProcessed.toISOString(),
                count: this.currentDayCount,
            };
        }
        if (this.streakCount > stats.streak.count) {
            stats.streak = {
                date: this.streakStart?.toISOString() ?? null,
                count: this.streakCount,
            };
        }
        if (this.conversationCount > stats.longestConversation.messageCount) {
            stats.longestConversation = {
                start: this.conversationStart?.toISOString() ?? null,
                end: this.lastProcessed?.toISOString() ?? null,
                messageCount: this.conversationCount,
            };
        }
        if (this.lastAuthor) {
            const prevBest = stats.longestAuthorChain[this.lastAuthor]?.count ?? 0;
            if (this.currentChain > prevBest) {
                stats.longestAuthorChain[this.lastAuthor] = {
                    date: this.lastProcessed?.toISOString() ?? null,
                    count: this.currentChain,
                };
            }
            if (this.doubleTexts > 1) {
                stats.doubleTextingPerAuthor[this.lastAuthor] ??= {};
                stats.doubleTextingPerAuthor[this.lastAuthor][this.doubleTexts] =
                    (stats.doubleTextingPerAuthor[this.lastAuthor][this.doubleTexts] ?? 0) + 1;
            }
        }
    }
}
