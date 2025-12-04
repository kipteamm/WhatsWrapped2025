import JSZip from 'jszip';


async function parseInput(input: HTMLInputElement | null): Promise<void> {
    if (!input) return;

    const label = document.getElementById("label")!;
    label.classList.add("loading");
    label.innerHTML = "Loading...";

    try {
        const file = input.files![0]!;
        const fileType = file.name.split('.').pop()!.toLowerCase();

        if (fileType === "txt") {
            const reader = new FileReader();
            reader.onload = event => window.splitLines(event.target!.result as string);
            reader.onerror = error => {
                console.error("Error reading file:", error);
                alert("Error reading .txt file.");
            };
            reader.readAsText(file);
            return;
        } 
        
        if (fileType === "zip") {
            const zip = new JSZip();
            await zip.loadAsync(file);

            // Find the first .txt file in the zip
            const txtFiles = Object.keys(zip.files).filter(path => path.endsWith('.txt'));
            if (txtFiles.length === 0) throw new Error("No .txt file found in the .zip archive.");
            
            const txtFile = zip.file(txtFiles[0]);
            if (!txtFile) throw new Error("Could not access .txt file in the archive.");

            const txtContent = await txtFile.async("text");
            window.splitLines(txtContent);
            return;
        } 
        
        throw new Error("Unsupported file type. Please upload a .txt or .zip file.");
    } catch (error) {
        alert("Invalid chat export. " + (error as Error).message);
    }
}

// @ts-ignore
window.parseInput = (input: HTMLInputElement) => parseInput(input);