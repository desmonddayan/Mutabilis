import './demosection.css'

import { useRef, useState } from "react";
import DemoAnimation from "./assets/animation/DemoAnimation.jsx";
import { orbDataUrl } from "./assets/bubble/orbGL.js";

const STEPS = [
    { label: "Step 1", title: "Snap Three Photos", text: "In the same lighting and angle everyday take two side profile selfies and one forward facing selfie.", colors: ["#1478FF", "#E6F2FF"] },
    { label: "Step 2", title: "Log Your Day", text: "Add a short diary, the products you used, and how you slept, how much you drank, and felt.", colors: ["#FFD36E", "#FF8A3D", "#FF4F8B", "#D7263D"] },
    { label: "Step 3", title: "Ask What Changed", text: "Ask about a certain day and why your skin may have changed.", colors: ["#2EE6C9", "#1478FF", "#8A5CFF"] },
];

function DemoSection() {
    const [active, setActive] = useState(0);
    const [progress, setProgress] = useState(0);
    const [start, setStart] = useState(0);
    const [runKey, setRunKey] = useState(0);

    const jumpTo = (i) => { setStart(i); setRunKey((k) => k + 1); };

    return (
        <div className="tour">
            <div className="steps" role="tablist" aria-label="Demo steps">
                {STEPS.map((s, i) => (
                    <button key={i} type="button" role="tab" aria-selected={i === active} className="step" onClick={() => jumpTo(i)}>
          <span className="stepHead">
            <img className="stepDot" src={orbDataUrl(s.colors)} alt="" />
            <span>
              <p className="landingPageStepLabel">{s.label}</p>
              <p className="landingPageStepName">{s.title}</p>
            </span>
          </span>
                        <span className="stepDesc"><span>{s.text}</span></span>
                        {i === active && (
                            <span className="stepBar"><i style={{ transform: `scaleX(${progress})` }} /></span>
                        )}
                    </button>
                ))}
            </div>

            <div className="tourScreen">
                <DemoAnimation key={runKey} startStep={start} onStep={setActive} onStepProgress={setProgress} />
            </div>
        </div>
    );
}

export default DemoSection;