"use client";

import { Camera, CameraOff, Keyboard, Loader2 } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";

interface Props {
  /** Called with the decoded QR text, or with whatever was typed in the manual box. */
  onResult: (text: string) => void;
  /** Disables input while the parent is resolving a result. */
  busy?: boolean;
  manualLabel?: string;
  manualPlaceholder?: string;
  manualButton?: string;
}

const READER_ID = "qr-reader";

/** Module-level queue: camera start/stop operations run strictly one after another. */
let cameraQueue: Promise<void> = Promise.resolve();

/** html5-qrcode camera scanner with a manual-entry fallback for demos without a webcam. */
export default function QrScanner({
  onResult,
  busy = false,
  manualLabel = "Or enter UHID manually",
  manualPlaceholder = "MS-2026-1042",
  manualButton = "Find Patient",
}: Props) {
  const [cameraOn, setCameraOn] = useState(true);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [manual, setManual] = useState("");

  // Keep the latest callback without restarting the camera on every render.
  const onResultRef = useRef(onResult);
  onResultRef.current = onResult;
  const lastScan = useRef<{ text: string; at: number }>({ text: "", at: 0 });

  useEffect(() => {
    if (!cameraOn) return;

    let cancelled = false;
    let stop: (() => Promise<void>) | null = null;
    setStarting(true);
    setCameraError(null);

    // Starts and stops are serialised through one queue so that a quick
    // unmount/remount (React strict mode, fast navigation) can never leave two
    // scanners fighting over the same element.
    cameraQueue = cameraQueue.then(async () => {
      if (cancelled) return;
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        if (cancelled) return;
        const scanner = new Html5Qrcode(READER_ID);

        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 230, height: 230 } },
          (decodedText: string) => {
            // The camera fires many times per second; ignore repeats of the same code.
            const now = Date.now();
            if (decodedText === lastScan.current.text && now - lastScan.current.at < 3000) return;
            lastScan.current = { text: decodedText, at: now };
            onResultRef.current(decodedText);
          },
          () => {
            /* no QR in this frame — expected, ignore */
          }
        );

        stop = async () => {
          try {
            await scanner.stop();
            scanner.clear();
          } catch {
            /* already stopped */
          }
        };
      } catch (err) {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : String(err);
          setCameraError(
            /permission|notallowed/i.test(message)
              ? "Camera permission was denied. Allow camera access or use manual entry below."
              : "No camera available. Use manual entry below."
          );
          setCameraOn(false);
        }
      } finally {
        if (!cancelled) setStarting(false);
      }
    });

    return () => {
      cancelled = true;
      cameraQueue = cameraQueue.then(async () => {
        if (stop) await stop();
      });
    };
  }, [cameraOn]);

  function submitManual(event: FormEvent) {
    event.preventDefault();
    const value = manual.trim();
    if (value && !busy) onResult(value);
  }

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
        <div id={READER_ID} className={cameraOn ? "min-h-[260px] w-full" : "hidden"} />
        {(!cameraOn || starting) && (
          <div
            className={`flex min-h-[260px] flex-col items-center justify-center gap-3 px-6 text-center text-slate-300 ${
              cameraOn ? "absolute inset-0 bg-slate-900" : ""
            }`}
          >
            {starting ? (
              <>
                <Loader2 className="h-7 w-7 animate-spin" />
                <p className="text-sm">Starting camera…</p>
              </>
            ) : (
              <>
                <CameraOff className="h-7 w-7" />
                <p className="text-sm">{cameraError ?? "Camera is off."}</p>
              </>
            )}
          </div>
        )}
      </div>

      <button type="button" className="btn btn-outline w-full" onClick={() => setCameraOn((on) => !on)}>
        {cameraOn ? <CameraOff className="h-4 w-4" /> : <Camera className="h-4 w-4" />}
        {cameraOn ? "Turn Camera Off" : "Start Camera"}
      </button>

      <form onSubmit={submitManual} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
        <label htmlFor="qr-manual" className="label flex items-center gap-1.5">
          <Keyboard className="h-3.5 w-3.5" />
          {manualLabel}
        </label>
        <div className="flex gap-2">
          <input
            id="qr-manual"
            className="input font-mono"
            placeholder={manualPlaceholder}
            value={manual}
            onChange={(e) => setManual(e.target.value)}
            autoComplete="off"
          />
          <button type="submit" className="btn btn-primary shrink-0" disabled={busy || !manual.trim()}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {manualButton}
          </button>
        </div>
      </form>
    </div>
  );
}
