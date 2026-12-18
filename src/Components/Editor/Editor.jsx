
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import {
    ArrowLeft,
    Download,
    FileText,
    Type,
    Check,
    X,
    Trash2,
    MousePointer2,
} from "lucide-react";

import { Document, Page, pdfjs } from "react-pdf";
import { PDFDocument, rgb } from "pdf-lib";

import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url
).toString();

// Create text image with Arabic support
const createTextImage = async (value, fontSize) => {
    const hasArabic = /[\u0600-\u06FF]/.test(value);

    // Load Amiri font
    try {
        if (!document.fonts.check(`${fontSize}px Amiri`)) {
            const fontFace = new FontFace(
                "Amiri",
                "url('/fonts/Amiri-Regular.ttf')"
            );

            const loadedFont = await fontFace.load();
            document.fonts.add(loadedFont);
        }
    } catch (error) {
        console.warn("Amiri font loading failed:", error);
    }

    const fontFamily = document.fonts.check(`${fontSize}px Amiri`)
        ? "Amiri"
        : "Arial";

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    const padding = 8;
    const pixelRatio = 2;

    ctx.font = `${fontSize}px "${fontFamily}"`;

    const textWidth = ctx.measureText(value).width;

    const canvasWidth = Math.ceil(textWidth + padding * 2);
    const canvasHeight = Math.ceil(fontSize * 2 + padding * 2);

    canvas.width = Math.max(1, canvasWidth * pixelRatio);
    canvas.height = Math.max(1, canvasHeight * pixelRatio);

    // Setting canvas dimensions resets context settings
    ctx.scale(pixelRatio, pixelRatio);

    ctx.font = `${fontSize}px "${fontFamily}"`;
    ctx.fillStyle = "#1E2433";
    ctx.textBaseline = "middle";

    // Let the browser handle Arabic direction and shaping
    ctx.direction = hasArabic ? "rtl" : "ltr";
    ctx.textAlign = hasArabic ? "right" : "left";

    ctx.fillText(
        value,
        hasArabic ? canvasWidth - padding : padding,
        canvasHeight / 2
    );

    const blob = await new Promise((resolve, reject) => {
        canvas.toBlob((result) => {
            if (result) {
                resolve(result);
            } else {
                reject(new Error("Could not create text image"));
            }
        }, "image/png");
    });

    const bytes = new Uint8Array(await blob.arrayBuffer());

    return {
        bytes,
        width: canvasWidth,
        height: canvasHeight,
    };
};

const Editor = () => {
    const location = useLocation();
    const navigate = useNavigate();

    const pdf = location.state?.pdf;
    const name = location.state?.name;

    const [numPages, setNumPages] = useState(0);
    const [tool, setTool] = useState("select");
    const [elements, setElements] = useState([]);
    const [selectedId, setSelectedId] = useState(null);
    const [text, setText] = useState("");
    const [downloading, setDownloading] = useState(false);

    const pageWidth = Math.min(850, window.innerWidth - 48);

    const selectedElement = elements.find(
        (item) => item.id === selectedId
    );

    // Add elements
    const addElement = (e, pageNumber) => {
        if (tool === "select") return;

        if (tool === "text" && !text.trim()) return;

        const rect = e.currentTarget.getBoundingClientRect();

        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;

        const newElement = {
            id: Date.now(),
            type: tool,
            value: tool === "text" ? text : "",
            x,
            y,
            pageNumber,
            fontSize: 24,
        };

        setElements((prev) => [...prev, newElement]);
        setSelectedId(newElement.id);

        if (tool === "text") {
            setText("");
        }
    };

    // Update text
    const updateText = (value) => {
        setElements((prev) =>
            prev.map((item) =>
                item.id === selectedId
                    ? { ...item, value }
                    : item
            )
        );
    };

    // Delete element
    const deleteElement = () => {
        setElements((prev) =>
            prev.filter((item) => item.id !== selectedId)
        );

        setSelectedId(null);
    };

    // Download edited PDF
    const downloadPDF = async () => {
        try {
            setDownloading(true);

            if (!pdf) {
                throw new Error("No PDF file found");
            }

            const pdfBytes = await pdf.arrayBuffer();

            const existingPdf = await PDFDocument.load(pdfBytes);

            const pages = existingPdf.getPages();

            // Add elements
            for (const item of elements) {
                const page = pages[item.pageNumber - 1];

                if (!page) continue;

                const { width, height } = page.getSize();

                const x = (item.x / 100) * width;
                const y = height - (item.y / 100) * height;

                const scale = width / pageWidth;

                // Text
                if (item.type === "text" && item.value.trim()) {
                    const textImage = await createTextImage(
                        item.value,
                        item.fontSize
                    );

                    const image = await existingPdf.embedPng(
                        textImage.bytes
                    );

                    page.drawImage(image, {
                        x,
                        y: y - textImage.height * scale,
                        width: textImage.width * scale,
                        height: textImage.height * scale,
                    });
                }

                // Check
                if (item.type === "check") {
                    const size = 18 * scale;

                    page.drawLine({
                        start: { x, y: y - size * 0.5 },
                        end: {
                            x: x + size * 0.4,
                            y: y - size,
                        },
                        thickness: 3 * scale,
                        color: rgb(0.1, 0.65, 0.35),
                    });

                    page.drawLine({
                        start: {
                            x: x + size * 0.4,
                            y: y - size,
                        },
                        end: {
                            x: x + size * 1.5,
                            y: y + size * 0.5,
                        },
                        thickness: 3 * scale,
                        color: rgb(0.1, 0.65, 0.35),
                    });
                }

                // Cross
                if (item.type === "cross") {
                    const size = 12 * scale;

                    page.drawLine({
                        start: { x, y: y - size },
                        end: { x: x + size, y },
                        thickness: 3 * scale,
                        color: rgb(0.9, 0.2, 0.3),
                    });

                    page.drawLine({
                        start: { x, y },
                        end: {
                            x: x + size,
                            y: y - size,
                        },
                        thickness: 3 * scale,
                        color: rgb(0.9, 0.2, 0.3),
                    });
                }
            }

            // Save PDF
            const editedPdf = await existingPdf.save();

            const blob = new Blob([editedPdf], {
                type: "application/pdf",
            });

            const url = URL.createObjectURL(blob);

            const link = document.createElement("a");

            link.href = url;
            link.download = `edited-${name || "document.pdf"}`;

            document.body.appendChild(link);
            link.click();
            link.remove();

            setTimeout(() => {
                URL.revokeObjectURL(url);
            }, 3000);

        } catch (error) {
            console.error("Download failed:", error);
            alert(`Download failed: ${error.message}`);

        } finally {
            setDownloading(false);
        }
    };

    // No PDF selected
    if (!pdf) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-[#F0F2FF]">
                <FileText size={50} className="text-[#8C53FB] mb-4" />

                <h1 className="text-2xl font-bold text-[#1E2433]">
                    No PDF Selected
                </h1>

                <button
                    onClick={() => navigate("/")}
                    className="mt-5 px-6 py-3 rounded-xl text-white bg-linear-to-r from-[#8C53FB] to-[#4776E6]"
                >
                    Back Home
                </button>
            </div>
        );
    }

    return (
        <section className="min-h-screen bg-[#F0F2FF] p-6">

            {/* Header */}
            <div className="flex items-center justify-between gap-3 mb-6">

                <button
                    onClick={() => navigate("/")}
                    className="flex items-center gap-2 text-[#1E2433] font-semibold"
                >
                    <ArrowLeft size={20} />
                    Back
                </button>

                <h1 className="text-lg font-bold text-[#1E2433] flex items-center gap-2 truncate">
                    <FileText className="text-[#8C53FB] shrink-0" />
                    {name}
                </h1>

                <button
                    onClick={downloadPDF}
                    disabled={downloading}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg text-white bg-linear-to-r from-[#8C53FB] to-[#4776E6] disabled:opacity-50"
                >
                    <Download size={18} />
                    {downloading ? "Saving..." : "Download"}
                </button>

            </div>

            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-center gap-3 bg-white p-4 rounded-xl shadow-sm mb-6">

                <button
                    onClick={() => setTool("select")}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg ${
                        tool === "select"
                            ? "bg-[#8C53FB] text-white"
                            : "bg-[#F0F2FF] text-[#1E2433]"
                    }`}
                >
                    <MousePointer2 size={18} />
                    Select
                </button>

                <button
                    onClick={() => setTool("text")}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg ${
                        tool === "text"
                            ? "bg-[#8C53FB] text-white"
                            : "bg-[#F0F2FF] text-[#1E2433]"
                    }`}
                >
                    <Type size={18} />
                    Text
                </button>

                <button
                    onClick={() => setTool("check")}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg ${
                        tool === "check"
                            ? "bg-[#8C53FB] text-white"
                            : "bg-[#F0F2FF] text-[#1E2433]"
                    }`}
                >
                    <Check size={18} />
                    Check
                </button>

                <button
                    onClick={() => setTool("cross")}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg ${
                        tool === "cross"
                            ? "bg-[#8C53FB] text-white"
                            : "bg-[#F0F2FF] text-[#1E2433]"
                    }`}
                >
                    <X size={18} />
                    Cross
                </button>

                {selectedElement && (
                    <>
                        {selectedElement.type === "text" && (
                            <input
                                type="text"
                                value={selectedElement.value}
                                onChange={(e) =>
                                    updateText(e.target.value)
                                }
                                placeholder="Edit your text..."
                                className="border border-[#D8D9E8] rounded-lg px-3 py-2 outline-none focus:border-[#8C53FB]"
                            />
                        )}

                        <button
                            onClick={deleteElement}
                            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-50 text-red-500"
                        >
                            <Trash2 size={18} />
                            Delete
                        </button>
                    </>
                )}

            </div>

            {/* Text Input */}
            {tool === "text" && (
                <div className="max-w-md mx-auto mb-6">
                    <input
                        type="text"
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        placeholder="Write your text, then click on the PDF..."
                        className="w-full bg-white border border-[#D8D9E8] rounded-xl px-4 py-3 outline-none focus:border-[#8C53FB]"
                    />
                </div>
            )}

            {/* PDF Viewer */}
            <div className="flex flex-col items-center gap-6 overflow-x-auto">

                <Document
                    file={pdf}
                    suspense={false}
                    onLoadSuccess={({ numPages }) =>
                        setNumPages(numPages)
                    }
                    onLoadError={(error) =>
                        console.error("PDF load error:", error)
                    }
                    loading="Loading PDF..."
                    error="Failed to load PDF."
                >
                    {Array.from(
                        { length: numPages },
                        (_, index) => {
                            const pageNumber = index + 1;

                            return (
                                <div
                                    key={pageNumber}
                                    className={`relative bg-white shadow-lg ${
                                        tool === "select"
                                            ? "cursor-default"
                                            : "cursor-crosshair"
                                    }`}
                                    style={{ width: pageWidth }}
                                    onClick={(e) =>
                                        addElement(e, pageNumber)
                                    }
                                >

                                    <Page
                                        pageNumber={pageNumber}
                                        width={pageWidth}
                                        renderTextLayer={false}
                                        renderAnnotationLayer={false}
                                    />

                                    {/* Added Elements */}
                                    <div className="absolute inset-0 pointer-events-none">

                                        {elements
                                            .filter(
                                                (item) =>
                                                    item.pageNumber === pageNumber
                                            )
                                            .map((item) => (
                                                <div
                                                    key={item.id}
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setSelectedId(item.id);
                                                        setTool("select");
                                                    }}
                                                    className={`absolute pointer-events-auto select-none ${
                                                        selectedId === item.id
                                                            ? "outline-2 outline-[#8C53FB] rounded"
                                                            : ""
                                                    }`}
                                                    style={{
                                                        left: `${item.x}%`,
                                                        top: `${item.y}%`,
                                                        fontSize: `${item.fontSize}px`,
                                                        lineHeight: 1,
                                                        color:
                                                            item.type === "check"
                                                                ? "#16A34A"
                                                                : item.type === "cross"
                                                                    ? "#EF4444"
                                                                    : "#1E2433",
                                                    }}
                                                >
                                                    {item.type === "text" && item.value}
                                                    {item.type === "check" && "✓"}
                                                    {item.type === "cross" && "✕"}
                                                </div>
                                            ))}

                                    </div>
                                </div>
                            );
                        }
                    )}
                </Document>

            </div>

        </section>
    );
};

export default Editor;
