"use client";

import { BrowserMultiFormatReader } from "@zxing/browser";
import type { IScannerControls } from "@zxing/browser";
import { useEffect, useRef, useState } from "react";

export function CameraScanner({ onScan }: { onScan: (value: string) => void }) {
  const [active, setActive] = useState(false);
  const [message, setMessage] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const sessionRef = useRef(0);
  const lastCodeRef = useRef("");
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    sessionRef.current += 1;
    controlsRef.current?.stop();
    if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
  }, []);

  const stop = () => {
    sessionRef.current += 1;
    controlsRef.current?.stop();
    controlsRef.current = null;
    lastCodeRef.current = "";
    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
    setActive(false);
    setMessage("");
  };

  const start = async () => {
    if (!navigator.mediaDevices?.getUserMedia || !videoRef.current) {
      setMessage("Browser ini tidak mendukung akses kamera. Gunakan scanner USB atau input barcode.");
      return;
    }

    const session = ++sessionRef.current;
    setActive(true);
    setMessage("Mengaktifkan kamera. Izinkan akses kamera jika browser meminta.");
    try {
      const reader = new BrowserMultiFormatReader();
      const controls = await reader.decodeFromVideoDevice(undefined, videoRef.current, (result, error) => {
        if (session !== sessionRef.current) return;
        if (result) {
          const value = result.getText().trim();
          if (resetTimerRef.current) {
            clearTimeout(resetTimerRef.current);
            resetTimerRef.current = null;
          }
          if (value && value !== lastCodeRef.current) {
            lastCodeRef.current = value;
            onScan(value);
            setMessage(`Barcode terbaca: ${value}`);
          }
        } else if (error?.name === "NotFoundException" && lastCodeRef.current && !resetTimerRef.current) {
          resetTimerRef.current = setTimeout(() => {
            lastCodeRef.current = "";
            resetTimerRef.current = null;
          }, 700);
        }
      });

      if (session !== sessionRef.current) controls.stop();
      else {
        controlsRef.current = controls;
        setMessage("Kamera aktif. Arahkan barcode ke kamera.");
      }
    } catch {
      if (session === sessionRef.current) {
        setActive(false);
        setMessage("Kamera tidak dapat diakses. Izinkan akses kamera dan gunakan halaman HTTPS.");
      }
    }
  };

  return (
    <div className="camera-scanner">
      <div className="camera-actions">
        <button className="button button-secondary" type="button" onClick={active ? stop : start}>
          {active ? "Tutup kamera" : "Buka kamera"}
        </button>
        {message && <small role="status">{message}</small>}
      </div>
      <video ref={videoRef} className="camera-preview" muted playsInline hidden={!active} />
    </div>
  );
}
