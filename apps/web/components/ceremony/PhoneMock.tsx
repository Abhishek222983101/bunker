"use client";
// A phone mock that shows what the REAL phone should display at each step of the real flow.
import { QrGlyph } from "./Frame";
import "./ceremony-ui.css";

export type Guide = 0 | 1 | 2 | 3 | 4 | 5;
export function PhoneMock({ g, kind }: { g: Guide; kind: "exit" | "cancel" | "approve" | "proposal" }) {
  const hold = kind === "cancel" ? "Hold to cancel it" : "Hold to approve";
  return (
    <div className="cx-phone" aria-label="What the phone should show now" data-testid="phone-mock">
      <div className="cx-phone-screen">
        <div className="bar"><span>Bunker Key</span><span>airplane mode</span></div>
        {g === 0 && <><h4>Bunker Key</h4><p>Paired with this laptop ✓</p><span className="cx-pbtn">Scan a request</span><p>Open the app and unlock with your PIN. The laptop has no request yet.</p></>}
        {g === 1 && <><h4>Tap Scan a request</h4><span className="cx-pbtn" data-pulse="1">Scan a request</span><div className="cx-pcam"><i className="a" /><i className="b" /><QrGlyph seed={9} size={70} /></div><p>Point the camera at the code on this laptop.</p></>}
        {g === 2 && <><h4>{kind === "cancel" ? "Cancel this withdrawal?" : kind === "approve" ? "Approve this withdrawal?" : "Approve this exit?"}</h4><div className="cx-pamt">{kind === "exit" || kind === "proposal" ? "1" : "0.1"}<small>{kind === "exit" || kind === "proposal" ? "HBAR" : "USDC"}</small></div><span className="cx-pbtn" data-pulse="1">{hold}</span><p>Hold for one second. The phone signs three ways.</p></>}
        {g === 3 && <><h4>Signed ✓</h4><div className="cx-pcam" style={{ background: "#fff", border: "1px solid var(--hairline-strong)" }}><QrGlyph seed={2} size={96} live tick={0} /></div><p>An animated code. Keep it on screen while the laptop reads it.</p></>}
        {g === 4 && <><h4>Signed ✓</h4><p>The laptop has the full code and is checking the signatures. You can put the phone down.</p></>}
        {g === 5 && <><h4>Done ✓</h4><p>Tap Done on the phone. The laptop shows the result.</p><span className="cx-pbtn quiet">Done</span></>}
      </div>
    </div>
  );
}
