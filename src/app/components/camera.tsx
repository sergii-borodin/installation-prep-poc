"use client";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { createPortal } from "react-dom";
import { captureWindow, outputSize, sourceRect } from "../lib/capture";
import type { PhotoShape } from "../lib/data";
import { useI18n } from "../i18n/i18n";
import { fill } from "../i18n/strings";

type CameraPhoto = {
  id: string;
  title: string;
  shape: PhotoShape;
  example?: string;
};

type Still = {
  url: string;
  blob: Blob;
};

type ExamplePhotoProps = {
  src?: string;
  alt: string;
  className?: string;
  fallback: string;
};

/**
 * The key makes React start ExampleImage fresh whenever the photo changes,
 * so a "failed to load" flag from the previous photo never carries over.
 */
export function ExamplePhoto(props: ExamplePhotoProps) {
  return <ExampleImage key={props.src ?? ""} {...props} />;
}

function ExampleImage({ src, alt, className, fallback }: ExamplePhotoProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <span
        className={`example-fallback ${className ?? ""}`.trim()}
        role="img"
        aria-label={fallback}>
        {fallback}
      </span>
    );
  }

  return (
    <img
      className={className}
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
    />
  );
}

export function CameraScreen({
  photo,
  onClose,
  onUse,
}: {
  photo: CameraPhoto;
  onClose: () => void;
  onUse: (file: File) => void;
}) {
  const { copy } = useI18n();
  const videoRef = useRef<HTMLVideoElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const stillRef = useRef<Still | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [ready, setReady] = useState(false);
  const [still, setStill] = useState<Still | null>(null);
  const [enlarged, setEnlarged] = useState(false);
  const [landscape, setLandscape] = useState(false);
  const [box, setBox] = useState({ width: 0, height: 0 });

  useEffect(() => {
    stillRef.current = still;
  }, [still]);

  useEffect(() => {
    const media = window.matchMedia("(orientation: landscape)");
    const update = () => setLandscape(media.matches);
    update();
    media.addEventListener("change", update);
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    return () => {
      media.removeEventListener("change", update);
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
    };
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const update = () => {
      const rect = stage.getBoundingClientRect();
      setBox({ width: rect.width, height: rect.height });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let cancelled = false;
    const video = videoRef.current;

    async function start() {
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        setBlocked(true);
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
        });
        if (cancelled) {
          stopStream(stream);
          return;
        }
        streamRef.current = stream;
        if (video) {
          video.srcObject = stream;
          // A layout change can interrupt play(). The stream itself is still usable.
          video.play().catch(() => undefined);
        }
      } catch {
        if (!cancelled) setBlocked(true);
      }
    }

    void start();
    return () => {
      cancelled = true;
      stopStream(streamRef.current);
      streamRef.current = null;
      if (video) video.srcObject = null;
      if (stillRef.current) URL.revokeObjectURL(stillRef.current.url);
    };
  }, []);

  const windowRect = captureWindow(
    box.width,
    box.height,
    photo.shape,
    landscape,
  );
  const showGuide =
    photo.shape === "wide" && !landscape && !still && box.width > 0;

  async function takeFrame() {
    const video = videoRef.current;
    const stage = stageRef.current;
    if (!video || !stage || video.videoWidth === 0) return;
    const bounds = stage.getBoundingClientRect();
    const frame = captureWindow(
      bounds.width,
      bounds.height,
      photo.shape,
      landscape,
    );
    const source = sourceRect(
      frame,
      bounds.width,
      bounds.height,
      video.videoWidth,
      video.videoHeight,
    );
    const size = outputSize(source.width, source.height);
    const canvas = document.createElement("canvas");
    canvas.width = size.width;
    canvas.height = size.height;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.drawImage(
      video,
      source.x,
      source.y,
      source.width,
      source.height,
      0,
      0,
      size.width,
      size.height,
    );
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, "image/jpeg", 0.85);
    });
    if (!blob) return;
    if (stillRef.current) URL.revokeObjectURL(stillRef.current.url);
    const next = { url: URL.createObjectURL(blob), blob };
    stillRef.current = next;
    setStill(next);
  }

  function retake() {
    if (stillRef.current) URL.revokeObjectURL(stillRef.current.url);
    stillRef.current = null;
    setStill(null);
    void videoRef.current?.play();
  }

  function usePhoto() {
    if (!still) return;
    onUse(new File([still.blob], `${photo.id}.jpg`, { type: "image/jpeg" }));
  }

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (file) onUse(file);
  }

  return createPortal(
    <div
      className={landscape ? "camera is-landscape" : "camera"}
      role="dialog"
      aria-modal="true"
      aria-labelledby="camera-title">
      <div className="camera-stage" ref={stageRef}>
        <video
          ref={videoRef}
          className={still ? "camera-video is-hidden" : "camera-video"}
          autoPlay
          muted
          playsInline
          onLoadedData={() => setReady(true)}
        />
        {still ? (
          <img className="camera-still" src={still.url} alt={copy.justTaken} />
        ) : null}
        {showGuide ? (
          <>
            <div
              className="capture-dim"
              style={{ top: 0, left: 0, right: 0, height: windowRect.y }}
            />
            <div
              className="capture-dim"
              style={{
                top: windowRect.y + windowRect.height,
                left: 0,
                right: 0,
                bottom: 0,
              }}
            />
            <div
              className="capture-dim"
              style={{
                top: windowRect.y,
                left: 0,
                width: windowRect.x,
                height: windowRect.height,
              }}
            />
            <div
              className="capture-dim"
              style={{
                top: windowRect.y,
                left: windowRect.x + windowRect.width,
                right: 0,
                height: windowRect.height,
              }}
            />
            <div
              className="capture-window"
              data-capture-window="wide"
              style={{
                top: windowRect.y,
                left: windowRect.x,
                width: windowRect.width,
                height: windowRect.height,
              }}
            />
          </>
        ) : null}
      </div>

      <div className="camera-chrome">
        <button type="button" className="camera-cancel" onClick={onClose}>
          {copy.cancel}
        </button>
        <div className="camera-heading">
          <p>{copy.takeItLikeThis}</p>
          <h2 id="camera-title">{photo.title}</h2>
        </div>
        <button
          type="button"
          className={
            enlarged
              ? "example-corner is-enlarged"
              : showGuide
                ? "example-corner is-docked"
                : "example-corner"
          }
          style={
            showGuide && !enlarged
              ? {
                  top: windowRect.y,
                  left: windowRect.x + windowRect.width,
                  transform: "translate(-100%, calc(-100% - 8px))",
                }
              : undefined
          }
          onClick={() => setEnlarged((open) => !open)}
          aria-pressed={enlarged}>
          <ExamplePhoto
            src={photo.example}
            alt={fill(copy.exampleAlt, { title: photo.title })}
            className="example-shot"
            fallback={copy.exampleComing}
          />
          <span className="example-caption">{copy.examplePhoto}</span>
        </button>
        <div className="camera-actions">
          {blocked ? <p className="camera-note">{copy.cameraBlocked}</p> : null}
          {still ? (
            <div className="camera-choice">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={retake}>
                {copy.retake}
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={usePhoto}>
                {copy.usePhoto}
              </button>
            </div>
          ) : null}
          {!still && !blocked ? (
            <button
              type="button"
              className="shutter"
              aria-label={fill(copy.shutter, { title: photo.title })}
              disabled={!ready}
              onClick={() => void takeFrame()}
            />
          ) : null}
          <label className="choose-photo">
            {copy.chooseInstead}
            <input type="file" accept="image/*" onChange={chooseFile} />
          </label>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function stopStream(stream: MediaStream | null) {
  stream?.getTracks().forEach((track) => track.stop());
}
