import { useState } from "react";
import SignOutButton from "./SignOutButton";
import "./horizontalnavbar.css";

function HorizontalNavbar() {
    const [open, setOpen] = useState(() => window.matchMedia("(min-width: 641px)").matches);

    return (
        <>
            {open && (
                <button className="navBackdrop" aria-label="Close menu" onClick={() => setOpen(false)} />
            )}

            <nav className={`applicationnavbar ${open ? "" : "collapsed"}`}>
                <h2 className="titleNextToLogo">Mutabilis</h2>
                <SignOutButton />
            </nav>

            <button className="collapseButton" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? "Collapse menu" : "Expand menu"}>
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="3" y="4" width="18" height="16" rx="3" />
                    <path d="M9 4v16" />
                    <path d="M15 10l-2 2 2 2" />
                </svg>
            </button>
        </>
    );
}


export default HorizontalNavbar;