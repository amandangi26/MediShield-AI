"use client";

import { AlertCircle, Camera, Loader2, RefreshCw, Upload, Video, VideoOff, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface Props {
  open: boolean;
  onClose: () => void;
  onCapture: (base64Jpeg: string) => void;
  title?: string;
  description?: string;
  maxDimension?: number;
}

export default function CameraCaptureModal({
  open,
  onClose,
  onCapture,
  title = "Take Photo with Camera",
  description = "Position the medicine vial, strip, or paper report in view and snap a clear photo.",
  maxDimension = 1200,
}: Props) {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");

  const videoRef = useRef<HTMLVideoElement>(null);
  const fileFallbackRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      stopCamera();
      return;
    }
    void startCamera(facingMode);
    return () => {
      stopCamera();
    };
  }, [open, facingMode]);

  async function startCamera(mode: "environment" | "user") {
    stopCamera();
    setStarting(true);
    setCameraError(null);

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Camera API is not supported in this browser. Please use Chrome, Edge, or Safari.");
      }

      let mediaStream: MediaStream;
      try {
        mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: mode, width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false,
        });
      } catch {
        // Fallback to any available video stream
        mediaStream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
      }

      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        await videoRef.current.play().catch(() => {});
      }
    } catch (err: any) {
      console.error("[CameraCapture] Error:", err);
      const msg = err?.message || String(err);
      if (/permission|notallowed|denied/i.test(msg)) {
        setCameraError(
          "Camera permission was blocked. Click the lock/camera icon in your address bar (top left of the URL) to Allow Camera, then click 'Retry Camera'."
        );
      } else if (/notfound|device/i.test(msg)) {
        setCameraError("No camera found on this device. You can upload an image file instead.");
      } else {
        setCameraError(`Camera could not start (${msg}). Please upload an image instead.`);
      }
    } finally {
      setStarting(false);
    }
  }

  function stopCamera() {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }

  function snapPhoto() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;

    let width = video.videoWidth;
    let height = video.videoHeight;

    if (width > maxDimension || height > maxDimension) {
      if (width > height) {
        height = Math.round((height * maxDimension) / width);
        width = maxDimension;
      } else {
        width = Math.round((width * maxDimension) / height);
        height = maxDimension;
      }
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, width, height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    const base64 = dataUrl.replace(/^data:image\/[a-z]+;base64,/, "");

    stopCamera();
    onCapture(base64);
    onClose();
  }

  function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
          const base64 = dataUrl.replace(/^data:image\/[a-z]+;base64,/, "");
          stopCamera();
          onCapture(base64);
          onClose();
        }
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 bg-slate-50">
          <div className="flex items-center gap-2">
            <Camera className="h-5 w-5 text-medteal" />
            <h3 className="font-bold text-slate-900">{title}</h3>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs text-slate-600">{description}</p>

          {/* Video Stream Container */}
          <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-slate-950 flex items-center justify-center border border-slate-300 shadow-inner">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`h-full w-full object-cover ${facingMode === "user" ? "scale-x-[-1]" : ""}`}
            />

            {starting && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/80 text-white">
                <Loader2 className="h-8 w-8 animate-spin text-medteal" />
                <p className="mt-2 text-xs font-semibold">Opening Camera...</p>
              </div>
            )}

            {cameraError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/95 p-6 text-center text-white">
                <VideoOff className="h-10 w-10 text-alert mb-2" />
                <p className="text-xs font-bold text-red-300">{cameraError}</p>
                <div className="mt-4 flex flex-wrap gap-2 justify-center">
                  <button
                    type="button"
                    onClick={() => startCamera(facingMode)}
                    className="btn bg-white text-slate-900 hover:bg-slate-100 py-1.5 px-3 text-xs font-semibold"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Retry Camera
                  </button>
                  <button
                    type="button"
                    onClick={() => fileFallbackRef.current?.click()}
                    className="btn bg-medteal text-white hover:bg-teal-600 py-1.5 px-3 text-xs font-semibold"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Upload Photo File Instead
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
            <div className="flex items-center gap-2">
              <input
                type="file"
                ref={fileFallbackRef}
                onChange={handleFileSelected}
                accept="image/*"
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileFallbackRef.current?.click()}
                className="btn btn-outline py-2 px-3 text-xs font-medium"
              >
                <Upload className="h-3.5 w-3.5 text-slate-600" />
                Pick from Device
              </button>

              <button
                type="button"
                onClick={() => setFacingMode((prev) => (prev === "environment" ? "user" : "environment"))}
                disabled={starting || !!cameraError}
                className="btn btn-outline py-2 px-2.5 text-xs text-slate-600"
                title="Switch Front/Rear Camera"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Flip
              </button>
            </div>

            <button
              type="button"
              onClick={snapPhoto}
              disabled={starting || !!cameraError}
              className="btn bg-medteal text-white hover:bg-teal-600 py-2.5 px-6 text-sm font-bold shadow-md"
            >
              <Camera className="h-4 w-4" />
              Capture Photo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
