import React, { useState, useRef, useEffect } from "react";
import {
  ScanLine,
  Users,
  TriangleAlert,
  Grid2X2,
  Volume2,
  VolumeX,
  Settings2,
  Radio,
  Bell,
} from "lucide-react";
import Trend from "../components/Trend";
import { connect } from "../services/stream";

const colors = ["#35dcaa", "#facc55", "#fb923c", "#ff586e"];
const names = ["Normal", "Increasing", "High", "Critical"];
const initial = {
  mode: "simulation",
  rows: 2,
  cols: 3,
  thresholds: [5, 9, 14],
  duration: 10,
  surge: 7,
};
const clock = (t) => new Date(t).toLocaleTimeString("en-GB");

export default function Dashboard() {
  const [cfg, setCfg] = useState(initial),
    [frame, setFrame] = useState(null);
  const [events, setEvents] = useState([]),
    [points, setPoints] = useState([]);
  const [status, setStatus] = useState("Connecting…"),
    [sound, setSound] = useState(false);
  const [devices, setDevices] = useState([]),
    [running, setRunning] = useState(true);
  const canvas = useRef(),
    dialog = useRef(),
    audio = useRef();
  useEffect(() => {
    if (!running) return;
    let active = true;
    setFrame(null);
    setEvents([]);
    setPoints([]);
    fetch("/api/alerts?mode=" + cfg.mode)
      .then((r) => r.json())
      .then((rows) => {
        if (active)
          setEvents((prev) =>
            [
              ...prev,
              ...rows.filter((r) => !prev.some((e) => e.session === r.session)),
            ].slice(0, 50),
          );
      })
      .catch(() => {});
    const close = connect(
      cfg,
      cfg.file,
      canvas.current,
      (msg) => {
        setFrame(msg);
        setPoints((prev) => [
          ...prev.slice(-119),
          {
            time: clock(msg.time),
            total: msg.total,
            ...msg.counts.map(Number),
          },
        ]);
        if (msg.alerts.length) {
          setEvents((prev) => [...msg.alerts, ...prev].slice(0, 50));
          const a = audio.current;
          if (a) {
            const tone = a.createOscillator(),
              gain = a.createGain();
            gain.gain.value = 0.08;
            tone.frequency.value = 780;
            tone.connect(gain).connect(a.destination);
            tone.start();
            tone.stop(a.currentTime + 0.32);
          }
        }
      },
      setStatus,
    );
    return () => {
      active = false;
      close();
    };
  }, [cfg, running]);
  function apply(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    const thresholds = ["yellow", "orange", "red"].map((k) => Number(data[k]));
    if (!(thresholds[0] < thresholds[1] && thresholds[1] < thresholds[2]))
      return alert("Thresholds must increase.");
    if (data.mode === "file" && !data.file.size)
      return alert("Select a video file.");
    setCfg({
      mode: data.mode,
      file: data.mode === "file" ? data.file : null,
      camera: data.camera,
      thresholds,
      rows: +data.rows,
      cols: +data.cols,
      surge: +data.surge,
      duration: +data.duration,
    });
    setRunning(true);
    dialog.current.close();
  }
  const grid = {
    gridTemplateColumns: "repeat(" + cfg.cols + ",1fr)",
    gridTemplateRows: "repeat(" + cfg.rows + ",1fr)",
  };
  const live = running && status === "Monitoring";
  return (
    <main className="max-w-[1500px] mx-auto p-4 md:p-8">
      <header className="flex flex-wrap items-center gap-3 mb-6">
        <ScanLine size={34} color="#39e3c3" />
        <h1 className="text-2xl font-bold mr-auto">Crowd AI</h1>
        <button
          aria-label="Toggle audible warnings"
          onClick={() => {
            if (sound) {
              audio.current.close();
              audio.current = null;
            } else {
              audio.current = new AudioContext();
              audio.current.resume();
            }
            setSound(!sound);
          }}
        >
          {sound ? <Volume2 /> : <VolumeX />}
        </button>
        <button
          onClick={() => {
            dialog.current.showModal();
            navigator.mediaDevices
              ?.enumerateDevices()
              .then((d) => setDevices(d.filter((x) => x.kind === "videoinput")))
              .catch(() => {});
          }}
        >
          <Settings2 />
          Configure
        </button>
        <button
          onClick={() => {
            if (live) setRunning(false);
            else {
              setCfg({ ...cfg });
              setRunning(true);
            }
          }}
        >
          {live ? "Stop" : "Restart"}
        </button>
      </header>
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <h2 className="mr-auto">Operations overview</h2>
        <strong className="uppercase tracking-widest text-amber-300">
          {cfg.mode === "simulation"
            ? "Simulation · synthetic data"
            : cfg.mode === "file"
              ? "Recorded video"
              : "Webcam"}
        </strong>
        <span role="status">
          {running ? status : "Stopped"} {frame && " · " + clock(frame.time)}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-2 md:gap-4 mb-4">
        {[
          [Users, "People", frame?.total],
          [
            TriangleAlert,
            "Red zones",
            frame?.levels.filter((l) => l === 3).length,
          ],
          [Grid2X2, "Zones", cfg.rows * cfg.cols],
        ].map(([Icon, title, value], i) => (
          <section key={title}>
            <Icon
              color={i === 1 ? colors[3] : "#47dec6"}
              className="float-right hidden sm:block"
            />
            {title}
            <div className="text-3xl font-semibold mt-2 text-white">
              {live || i === 2 ? value : "—"}
            </div>
          </section>
        ))}
      </div>
      <div className="grid lg:grid-cols-[2.3fr_1fr] gap-4">
        <div className="grid gap-4 min-w-0">
          <section>
            <h2>
              <Radio /> Camera view{" "}
              <small className="ml-auto">{live ? "Tracking" : "Offline"}</small>
            </h2>
            <div className="relative mt-4 screen">
              <canvas
                ref={canvas}
                className="w-full"
                style={{ opacity: live ? 1 : 0 }}
              />
              {live && (
                <div className="absolute inset-0 grid" style={grid}>
                  {frame?.levels.map((l, i) => (
                    <div
                      key={i}
                      style={{
                        background: colors[l] + "10",
                        border: "1px solid " + colors[l] + "88",
                      }}
                    >
                      <b
                        style={{ color: colors[l] }}
                        className="bg-slate-950/80 px-1 text-xs"
                      >
                        Z{i + 1} · {frame.counts[i]}
                      </b>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
          <section className="min-w-0">
            <h2>
              Occupancy trend{" "}
              <small className="ml-auto">Last 120 samples</small>
            </h2>
            <Trend data={points} />
          </section>
        </div>
        <div className="grid gap-4 content-start">
          <section>
            <h2>Density heatmap</h2>
            <div className="grid gap-1 my-4" style={grid}>
              {live &&
                frame?.levels.map((l, i) => (
                  <div
                    className="text-center py-2 rounded"
                    key={i}
                    title={names[l]}
                    style={{ background: colors[l] + "26", color: colors[l] }}
                  >
                    Z{i + 1}
                    <br />
                    <b>{frame.counts[i]}</b>
                  </div>
                ))}
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {names.map((n, i) => (
                <span key={n} style={{ color: colors[i] }}>
                  ● {n} {[0, ...cfg.thresholds][i]}+
                </span>
              ))}
            </div>
          </section>
          <section>
            <h2>
              <Bell /> Alert history
            </h2>
            <small>All {cfg.mode} sessions · latest 50</small>
            <div className="max-h-[430px] overflow-auto" aria-live="polite">
              {!events.length && <p className="py-6">No alerts recorded</p>}
              {events.map((a, i) => (
                <article
                  className="border-t border-slate-700 py-3 mt-2"
                  key={i}
                >
                  <b
                    style={{
                      color:
                        a.kind === "Critical count" ? colors[3] : colors[2],
                    }}
                  >
                    Z{a.zone} · {a.kind}
                  </b>
                  <p className="my-1">{a.action}</p>
                  <small>
                    {new Date(a.time).toLocaleString()} · {a.rows}×{a.cols}
                  </small>
                </article>
              ))}
            </div>
          </section>
        </div>
      </div>
      <footer className="my-5">
        Experimental decision support only. Verify each warning with on-site
        staff. Counts cannot predict stampedes.
      </footer>
      <dialog
        ref={dialog}
        className="m-auto rounded-xl bg-slate-900 text-white p-6 w-[460px]"
      >
        <form onSubmit={apply} className="grid grid-cols-2 gap-4">
          <h2 className="col-span-2">Monitoring settings</h2>
          <label>
            Source
            <select name="mode" defaultValue={cfg.mode}>
              {["simulation", "webcam", "file"].map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <label>
            Camera
            <select name="camera">
              <option value="">Default</option>
              {devices.map((d, i) => (
                <option value={d.deviceId} key={i}>
                  {d.label || "Camera " + (i + 1)}
                </option>
              ))}
            </select>
          </label>
          <label className="col-span-2">
            Local video for file mode
            <input type="file" name="file" accept="video/*" />
          </label>
          {Object.entries({
            rows: 2,
            cols: 3,
            yellow: 5,
            orange: 9,
            red: 14,
            surge: 7,
            duration: 10,
          }).map(([k, v]) => (
            <label key={k} className="capitalize">
              {k === "duration"
                ? "Persistence (s)"
                : k === "surge"
                  ? "Rise in 5s"
                  : k}
              <input
                name={k}
                type="number"
                required
                min="1"
                max={["rows", "cols"].includes(k) ? 6 : 9999}
                defaultValue={v}
              />
            </label>
          ))}
          <p className="col-span-2 text-xs">
            Webcam and file frames are sent to the backend for analysis.
          </p>
          <button type="button" onClick={() => dialog.current.close()}>
            Cancel
          </button>
          <button className="!bg-teal-700">Apply & start</button>
        </form>
      </dialog>
    </main>
  );
}
