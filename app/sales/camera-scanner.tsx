"use client";

import { useEffect, useRef, useState } from "react";

type Detector = { detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue: string }>> };
type DetectorConstructor = new (options?: { formats?: string[] }) => Detector;

export function CameraScanner({ onScan }: { onScan: (value: string) => void }) {
  const [active, setActive] = useState(false);
  const [message, setMessage] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const frameRef = useRef<number | null>(null);
  const lastCodeRef = useRef("");

  useEffect(() => () => { if (frameRef.current) cancelAnimationFrame(frameRef.current); streamRef.current?.getTracks().forEach((track) => track.stop()); }, []);
  const stop = () => { if (frameRef.current) cancelAnimationFrame(frameRef.current); frameRef.current = null; streamRef.current?.getTracks().forEach((track) => track.stop()); streamRef.current = null; setActive(false); };
  const start = async () => {
    const DetectorClass = (window as unknown as { BarcodeDetector?: DetectorConstructor }).BarcodeDetector;
    if (!DetectorClass) { setMessage("Browser ini belum mendukung scanner kamera. Gunakan scanner USB atau field SKU."); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      streamRef.current = stream; setActive(true); setMessage("");
      if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play(); }
      const detector = new DetectorClass({ formats: ["ean_13", "ean_8", "code_128", "code_39", "upc_a", "upc_e", "qr_code"] });
      const scan = async () => {
        const video = videoRef.current;
        if (!video || video.readyState < 2) { frameRef.current = requestAnimationFrame(scan); return; }
        try { const codes = await detector.detect(video); const value = codes[0]?.rawValue?.trim(); if (value && value !== lastCodeRef.current) { lastCodeRef.current = value; onScan(value); setMessage(`Kode terbaca: ${value}`); setTimeout(() => { lastCodeRef.current = ""; }, 1200); } } catch { /* camera frames can fail while focusing */ }
        frameRef.current = requestAnimationFrame(scan);
      };
      frameRef.current = requestAnimationFrame(scan);
    } catch { setMessage("Kamera tidak dapat diakses. Periksa izin browser atau gunakan scanner USB."); }
  };
  return <div className="camera-scanner"><div className="camera-actions"><button className="button button-secondary" type="button" onClick={active ? stop : start}>{active ? "Tutup kamera" : "Buka kamera"}</button>{message && <small>{message}</small>}</div>{active && <video ref={videoRef} className="camera-preview" muted playsInline />}</div>;
}
