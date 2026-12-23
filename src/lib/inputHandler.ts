import JSZip from "jszip";
import { ChatParser } from "./parser/engine";
import type { AnalysisReport } from "./types";
import { ChatAnalyser } from "./analyser/engine";


export class InputHandler {

    private readonly parser: ChatParser
    private readonly analyser: ChatAnalyser;

    private readonly input: HTMLInputElement;
    private readonly label: HTMLElement;

    public onFinish: (report: AnalysisReport) => void = () => console.log("Finished, handler not set.");

    constructor() {
        this.parser = new ChatParser();
        this.analyser = new ChatAnalyser();
        
        this.input = document.getElementById("input") as HTMLInputElement;
        this.input.addEventListener("input", (ev) => this.handleInput())

        this.label = document.getElementById("label")!;
    }

    async handleInput(): Promise<void> {        
        if (this.input.files?.length === 0) return;

        this.label.classList.add("loading");
        this.label.textContent = "Loading...";

        try {
            const file = this.input.files?.item(0);
            if (!file) return;

            const text = await this.readExportText(file);
            const { messages, unparsedLines } = this.parser.parse(text);
            const report = this.analyser.analyse(messages);

            console.warn(unparsedLines);
            report.unparsedLines = unparsedLines;

            localStorage.setItem("report", JSON.stringify(report));
            this.onFinish(report);

        } catch (error) {
            alert(`Invalid chat export. ${(error as Error).message}`);
        } finally {
            this.label.classList.remove("loading");
        }
    }

    private async readExportText(file: File): Promise<string> {
        const ext = file.name.split(".").pop()?.toLowerCase();

        if (ext === "txt") 
            return file.text();

        if (ext !== "zip")
            throw new Error("Unsupported file type. Please upload a .txt or .zip file.");

        const zip = await JSZip.loadAsync(file);
        
        const txtPath = Object.keys(zip.files).find((path) => path.endsWith(".txt"));
        if (!txtPath) 
            throw new Error("No .txt file found in the .zip archive.");

        const entry = zip.file(txtPath);
        if (!entry) 
            throw new Error("Could not access .txt file in the archive.");
        
        return entry.async("text");
    }
}
