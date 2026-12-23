import { determineFormat } from "../parser/datetime";
import { type AnalysisReport, type ChatStats, createEmptyStats, type RawMessage } from "../types";
import type { AnalyzerModule } from "./module";
import { ContentMetricsModule } from "./modules/content";
import { TimelineMetricsModule } from "./modules/timeline";


export type ModuleFactory = () => AnalyzerModule;


export class ChatAnalyser {
    private readonly factories: ModuleFactory[];

    constructor() {
        this.factories = [
            () => new TimelineMetricsModule(),
            () => new ContentMetricsModule(),
        ];
    }

    analyse(messages: RawMessage[]): AnalysisReport {
        const [dayIndex, monthIndex, yearIndex] = determineFormat(messages);
        
        const dated = messages.map((message) => {
            const rawYear = message.dateParts[yearIndex];
            const year = rawYear < 2000 ? rawYear + 2000 : rawYear;
            const month = message.dateParts[monthIndex] - 1;
            const day = message.dateParts[dayIndex];
            const [hours, minutes, seconds] = message.time;

            return {
                message,
                date: new Date(year, month, day, hours, minutes, seconds),
            };
        });

        return this.analyzeMessages(dated);
    }

    private analyzeMessages(entries: Array<{ message: RawMessage; date: Date }>): AnalysisReport {
        const totalBucket = this.createBucket("total");
        const yearBuckets = new Map<number, { stats: ChatStats; modules: AnalyzerModule[] }>();

        for (const { message, date } of entries) {
            const year = date.getFullYear();
            let yearBucket = yearBuckets.get(year);
            if (!yearBucket) {
                yearBucket = this.createBucket(String(year));
                yearBuckets.set(year, yearBucket);
            }

            this.dispatchMessage(totalBucket, message, date);
            this.dispatchMessage(yearBucket, message, date);
        }

        for (const mod of totalBucket.modules)
            mod.onFinalize(totalBucket.stats);

        const byYear: Record<number, ChatStats> = {};
        
        for (const [year, bucket] of [...yearBuckets.entries()].sort(([a], [b]) => a - b)) {
            for (const mod of bucket.modules) 
                mod.onFinalize(bucket.stats);
            byYear[year] = bucket.stats;
        }

        return {
            total: totalBucket.stats,
            byYear,
            unparsedLines: [],
        };
    }

    private createBucket(scope: string) {
        return {
            stats: createEmptyStats(scope),
            modules: this.factories.map((make) => make()),
        };
    }

    private dispatchMessage(
        bucket: { stats: ChatStats; modules: AnalyzerModule[] },
        message: RawMessage,
        date: Date,
    ): void {
        for (const mod of bucket.modules)
            mod.onMessage(message, { date, stats: bucket.stats });
    }
}