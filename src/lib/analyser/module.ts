import type { ChatStats, RawMessage } from "../types";


export interface AnalyzerContext {
    date: Date;
    stats: ChatStats;
}

export interface AnalyzerModule {
    readonly name: string;

    onMessage(message: RawMessage, ctx: AnalyzerContext): void;
    onFinalize(stats: ChatStats): void;
}

/** Example of adding a a new module without touching core stats */
// export class LinkCountModule implements AnalyzerModule {
//     readonly name = "links";
//     private readonly pattern = /https?:\/\/\S+/gi;

//     onMessage(message: RawMessage, { stats }: AnalyzerContext): void {
//         if (message.isSystem) return;
//         const matches = message.content.match(this.pattern);
//         if (!matches) return;

//         const bucket = (stats.extensions.linksPerAuthor ??= {}) as Record<string, number>;
//         bucket[message.author] = (bucket[message.author] ?? 0) + matches.length;
//     }

//     onFinalize(_stats: ChatStats): void {}
// }
