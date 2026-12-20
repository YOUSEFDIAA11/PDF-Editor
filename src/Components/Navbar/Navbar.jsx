import { FileText } from "lucide-react";

const Navbar = () => {
    return (
        <div className="p-4 px-50 flex gap-1.5 max-[550px]:px-12 ">
            {/* Logo */}
            <FileText size={38} className="drop-shadow-[-2px_0px_22px_#6C63FF] text-[#8C53FB]" />

            <div className="font-poppins font-medium text-xl -translate-y-1">
                <span className="text-[#8C53FB]">PDF</span>{" "}
                <span className="text-[#4776E6]">Editor</span>
                <div className="text-[11px] font-poppins text-[#bbbbbb]">Fast, Free, Lovely</div>
            </div>
        </div>
    )
}

export default Navbar
