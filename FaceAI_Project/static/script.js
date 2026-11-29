
const video = document.getElementById("video");
const canvas = document.getElementById("canvas");
const result = document.getElementById("result");

const startBtn = document.getElementById("startBtn");
const stopBtn = document.getElementById("stopBtn");

const faceCount = document.getElementById("faceCount");
const handCount = document.getElementById("handCount");

const statusText = document.getElementById("status");
const placeholder = document.getElementById("placeholder");

const ctx = canvas.getContext("2d");

let stream = null;
let timer = null;
let processing = false;
let active = false;

startBtn.addEventListener("click", startCamera);
stopBtn.addEventListener("click", stopCamera);

async function startCamera() {
    try {
        stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false
        });

        video.srcObject = stream;
        await video.play();

        active = true;

        video.style.display = "block";
        result.style.display = "none";
        placeholder.style.display = "none";

        startBtn.disabled = true;
        stopBtn.disabled = false;

        statusText.textContent = "LIVE";
        statusText.style.color = "green";

        timer = setInterval(processFrame, 700);

    } catch (error) {
        alert("Camera permission required: " + error.message);
        stopCamera();
    }
}

async function processFrame() {
    if (!active || processing || video.readyState < 2) return;

    processing = true;

    try {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        ctx.drawImage(video, 0, 0);

        const image = canvas.toDataURL("image/jpeg", 0.65);

        const response = await fetch("/detect", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ image })
        });

        if (!response.ok) {
            throw new Error("Detection server error");
        }

        const data = await response.json();

        if (!active) return;

        faceCount.textContent = data.count;
        handCount.textContent = data.hand_count;

        result.src = "data:image/jpeg;base64," + data.image;
        result.style.display = "block";
        video.style.display = "none";

    } catch (error) {
        console.error(error);
        statusText.textContent = "ERROR";

    } finally {
        processing = false;
    }
}

function stopCamera() {
    active = false;

    if (timer) {
        clearInterval(timer);
        timer = null;
    }

    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
    }

    video.srcObject = null;

    video.style.display = "none";
    result.style.display = "none";
    placeholder.style.display = "block";

    faceCount.textContent = "0";
    handCount.textContent = "0";

    statusText.textContent = "OFFLINE";
    statusText.style.color = "red";

    startBtn.disabled = false;
    stopBtn.disabled = true;

    processing = false;
}

window.addEventListener("pagehide", stopCamera);
