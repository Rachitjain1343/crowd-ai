export function connect(cfg, file, canvas, update, status) {
  const video = document.createElement("video");
  video.muted = video.playsInline = true;
  const buffer = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const sim = cfg.mode === "simulation";
  let closed = false,
    timer,
    socket,
    url,
    camera,
    watchdog;

  function stop(message) {
    if (closed) return;
    closed = true;
    clearTimeout(timer);
    clearTimeout(watchdog);
    socket?.close();
    video.pause();
    camera?.getTracks().forEach((track) => track.stop());
    if (url) URL.revokeObjectURL(url);
    if (message) status(message);
  }

  async function send() {
    if (closed) return;
    if (video.ended) return stop("Playback complete");
    watchdog = setTimeout(() => stop("Stream timeout · restart"), 90000);
    if (sim) return socket.send(new ArrayBuffer(0));
    buffer.getContext("2d").drawImage(video, 0, 0, buffer.width, buffer.height);
    buffer.toBlob(
      (blob) => {
        if (!closed && blob) socket.send(blob);
      },
      "image/jpeg",
      0.83,
    );
  }

  async function start() {
    status("Connecting…");
    canvas.width = 960;
    canvas.height = 540;
    if (!sim) {
      if (file) video.src = url = URL.createObjectURL(file);
      else {
        camera = await navigator.mediaDevices.getUserMedia({
          video: cfg.camera ? { deviceId: { exact: cfg.camera } } : true,
        });
        if (closed) return camera.getTracks().forEach((track) => track.stop());
        video.srcObject = camera;
      }
      await video.play();
      if (closed) return;
      buffer.width = canvas.width = Math.min(960, video.videoWidth);
      buffer.height = canvas.height = Math.round(
        (buffer.width * video.videoHeight) / video.videoWidth,
      );
      if (file) video.pause();
    }
    socket = new WebSocket(
      (location.protocol === "https:" ? "wss://" : "ws://") +
        location.host +
        "/ws",
    );
    socket.onopen = () => {
      socket.send(JSON.stringify(cfg));
      send();
    };
    socket.onclose = (e) => stop(e.reason || "Disconnected · restart");
    socket.onmessage = (e) => {
      if (closed) return;
      clearTimeout(watchdog);
      const msg = JSON.parse(e.data);
      if (file && video.paused && !video.ended)
        video.play().catch(() => stop("Playback failed"));
      if (sim) ctx.clearRect(0, 0, 960, 540);
      else ctx.drawImage(buffer, 0, 0);
      for (const [x, y, r, b, id] of msg.boxes) {
        const w = canvas.width,
          h = canvas.height;
        ctx.fillStyle = "#b3d4ee";
        if (sim) {
          ctx.beginPath();
          ctx.arc(((x + r) * w) / 2, y * h + 8, 6, 0, 2 * Math.PI);
          ctx.fill();
          ctx.fillRect(x * w + 6, y * h + 17, 17, 25);
        }
        ctx.strokeStyle = "#5fffe0";
        ctx.strokeRect(x * w, y * h, (r - x) * w, (b - y) * h);
        if (!sim && id) ctx.fillText("#" + id, x * w, y * h + 10);
      }
      status("Monitoring");
      update(msg);
      timer = setTimeout(send, sim ? 600 : 70);
    };
  }
  start().catch((err) => stop(err.message));
  return () => stop();
}
