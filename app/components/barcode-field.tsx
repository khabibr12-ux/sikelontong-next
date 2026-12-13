"use client";

import { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader } from "@zxing/browser";
import type { IScannerControls } from "@zxing/browser";

export function BarcodeField({ initialValue = "", name = "barcode" }: { initialValue?: string; name?: string }) {
  const [value, setValue] = useState(initialValue);
  const [active, setActive] = useState(false);
  const [message, setMessage] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<IScannerControls | null>(null);

  useEffect(() => () => controlsRef.current?.stop(), []);

  const stop = () => {
    controlsRef.current?.stop();
    controlsRef.current = null;
    setActive(false);
  };

  const start = async () => {
    if (!navigator.mediaDevices?.getUserMedia || !videoRef.current) {
      setMessage("Kamera tidak tersedia. Masukkan barcode secara manual.");
      return;
    }
    setActive(true);
    setMessage("Arahkan kamera ke barcode...");
    try {
      const reader = new BrowserMultiFormatReader();
      const controls = await reader.decodeFromVideoDevice(undefined, videoRef.current, (result) => {
        if (!result) return;
        const code = result.getText().trim();
        if (code) {
          setValue(code);
          setMessage(`Barcode terbaca: ${code}`);
          controls.stop();
          controlsRef.current = null;
          setActive(false);
        }
      });
      controlsRef.current = controls;
    } catch {
      setActive(false);
      setMessage("Kamera tidak dapat diakses. Pastikan izin kamera dan HTTPS aktif.");
    }
  };

  return (
    <div className="barcode-admin">
      <input
        className="field"
        id={name}
        name={name}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        inputMode="numeric"
        autoComplete="off"
        placeholder="Masukkan atau foto barcode produk"
      />
      <button type="button" className="button button-secondary" onClick={active ? stop : start}>
        {active ? "Tutup kamera" : "Foto barcode"}
      </button>
      {message && <small className="field-help" role="status">{message}</small>}
      <video ref={videoRef} className="camera-preview barcode-preview" muted playsInline hidden={!active} />
    </div>
  );
}
