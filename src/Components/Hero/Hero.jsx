
import { Sparkles, Upload } from "lucide-react";
import { useRef } from "react";
import { useNavigate } from "react-router-dom";

const Hero = () => {
    const pdfRef = useRef(null);
    const navigate = useNavigate();

    const handleFile = (e) => {
        const file = e.target.files[0];

        if (file && file.type === "application/pdf") {
            navigate("/editor", {
                state: {
                    pdf: file,
                    name: file.name
                }
            });
        }

        e.target.value = "";
    };

    return (
        <section className="relative min-h-155 overflow-hidden bg-[#F0F2FF]">
            {/* Background */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute w-200 h-200 bg-[#C9D8FF] rounded-full blur-[120px] -left-20 top-20" />

                <div className="absolute w-150 h-150 bg-[#D9C8FF] rounded-full blur-[130px] right-0 top-10" />

                <div className="absolute w-75 h-75 bg-[#D5DFFF] rounded-full blur-[120px] opacity-50 bottom-0 left-1/3" />
            </div>

            <div className="relative flex flex-col items-center justify-center mt-35">
                <button className="font-semibold bg-white flex items-center justify-center p-2 rounded-[20px] px-4 gap-1.5 text-sm">
                    <Sparkles size={15} className="text-[#8C53FB]" />
                    100% Free Forever
                </button>

                <div className="text-5xl font-bold font-poppins flex flex-col items-center justify-center mt-6 gap-2">
                    <h1 className="text-[#1E2433]">PDF Tools That</h1>
                    <h1 className="text-[#8C53FB]">Just Work</h1>
                </div>

                <span className="mt-4 text-[#999999] font-semibold text-center">
                    Convert, merge, compress, and edit PDFs with ease. No sign-up <br />
                    required. Lightning fast. Beautifully simple.
                </span>

                <input
                    type="file"
                    accept=".pdf,application/pdf"
                    ref={pdfRef}
                    hidden
                    onChange={handleFile}
                />

                <button
                    onClick={() => pdfRef.current.click()}
                    className="text-white p-3 rounded-lg px-6 cursor-pointer flex items-center justify-center mt-8 gap-1.5 bg-linear-to-r from-[#8C53FB] to-[#4776E6]"
                >
                    <Upload size={14} />
                    Upload Your File
                </button>
            </div>
        </section>
    );
};

export default Hero;
