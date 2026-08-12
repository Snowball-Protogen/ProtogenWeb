"use strict";


/* =========================================================
   PROTOGEN CONTROL
   ========================================================= */

let faces = [];
let currentFace = null;

let selectedFile = null;

let connected = false;
let currentMode = "camera";


/* =========================================================
   HELPERS
   ========================================================= */

function $(id) {
    return document.getElementById(id);
}


function safeOn(id, event, callback) {

    const element = $(id);

    if (!element) {
        console.warn("Missing element:", id);
        return;
    }

    element.addEventListener(
        event,
        callback
    );

}


/* =========================================================
   AUTO-SIZE LED / PNG PREVIEWS
   ========================================================= */

function installPreviewSizing() {

    if (document.getElementById("protogen-preview-sizing")) {
        return;
    }

    const style = document.createElement("style");

    style.id = "protogen-preview-sizing";

    style.textContent = `
        .face-preview,
        .face-card,
        .led-preview,
        .preview,
        .asset-preview {

            display: flex;
            align-items: center;
            justify-content: center;

            overflow: hidden;

            box-sizing: border-box;
        }

        .face-preview img,
        .face-card img,
        .led-preview img,
        .preview img,
        .asset-preview img {

            display: block;

            max-width: 100%;
            max-height: 100%;

            width: 100%;
            height: 100%;

            aspect-ratio: 64 / 32;

            object-fit: contain;

            image-rendering: pixelated;
            image-rendering: crisp-edges;

            margin: auto;
        }

        .protogen-led-preview {

            width: 100%;
            aspect-ratio: 64 / 32;

            display: flex;
            align-items: center;
            justify-content: center;

            overflow: hidden;

            background: #050505;
        }

        .protogen-led-preview img {

            width: 100%;
            height: 100%;

            object-fit: contain;

            image-rendering: pixelated;
            image-rendering: crisp-edges;
        }
    `;

    document.head.appendChild(style);
}


/* =========================================================
   SIZE ONE IMAGE
   ========================================================= */

function sizeProtogenImage(img) {

    if (!img) {
        return;
    }

    img.style.maxWidth = "100%";
    img.style.maxHeight = "100%";

    img.style.width = "100%";
    img.style.height = "100%";

    img.style.aspectRatio = "64 / 32";

    img.style.objectFit = "contain";

    img.style.imageRendering = "pixelated";

    img.style.display = "block";
}


/* =========================================================
   SIZE ALL IMAGES
   ========================================================= */

function resizeAllProtogenImages() {

    document.querySelectorAll("img").forEach(
        img => sizeProtogenImage(img)
    );

}


/* =========================================================
   WATCH FOR NEW IMAGES
   ========================================================= */

function watchProtogenImages() {

    if (window.protogenImageObserver) {
        return;
    }

    window.protogenImageObserver =
        new MutationObserver(
            function () {

                resizeAllProtogenImages();

            }
        );

    window.protogenImageObserver.observe(
        document.body,
        {
            childList: true,
            subtree: true
        }
    );

}


/* =========================================================
   INITIALIZE PREVIEW SIZING
   ========================================================= */

function initPreviewSizing() {

    installPreviewSizing();

    resizeAllProtogenImages();

    watchProtogenImages();

    window.addEventListener(
        "resize",
        resizeAllProtogenImages
    );

}


/* =========================================================
   LOAD FACES.JSON
   ========================================================= */

async function loadFaces() {

    try {

        const response =
            await fetch(
                "faces.json",
                {
                    cache: "no-store"
                }
            );

        if (!response.ok) {
            throw new Error(
                "Could not load faces.json"
            );
        }

        const data =
            await response.json();

        if (Array.isArray(data)) {

            faces = data;

        } else if (Array.isArray(data.faces)) {

            faces = data.faces;

        } else {

            faces = [];

        }

        console.log(
            "Loaded faces:",
            faces.length
        );

        renderFaces();

    } catch (error) {

        console.error(
            "Failed to load faces.json:",
            error
        );

    }

}


/* =========================================================
   FACE NAME
   ========================================================= */

function getFaceName(face) {

    if (!face) {
        return "Unknown";
    }

    return (
        face.name ||
        face.id ||
        face.face ||
        "Unnamed"
    );

}


/* =========================================================
   FACE DATA
   ========================================================= */

function getFaceData(face) {

    if (!face) {
        return null;
    }

    return (
        face.data ||
        face.leds ||
        face.pixels ||
        face.matrix ||
        face.image ||
        null
    );

}


/* =========================================================
   CREATE LED PREVIEW
   ========================================================= */

function createLedPreview(face) {

    const wrapper =
        document.createElement("div");

    wrapper.className =
        "protogen-led-preview";

    const data =
        getFaceData(face);

    /*
       If the face contains an image URL,
       show it directly.
    */

    if (
        typeof data === "string" &&
        (
            data.startsWith("data:image") ||
            data.endsWith(".png") ||
            data.endsWith(".jpg") ||
            data.endsWith(".jpeg") ||
            data.endsWith(".webp")
        )
    ) {

        const img =
            document.createElement("img");

        img.src = data;

        img.alt =
            getFaceName(face);

        sizeProtogenImage(img);

        wrapper.appendChild(img);

        return wrapper;

    }


    /*
       If the JSON contains a 2D pixel matrix,
       draw it onto a canvas.
    */

    if (Array.isArray(data)) {

        const canvas =
            document.createElement("canvas");

        canvas.width = 64;
        canvas.height = 32;

        canvas.style.width = "100%";
        canvas.style.height = "100%";

        canvas.style.objectFit = "contain";

        canvas.style.imageRendering =
            "pixelated";

        const ctx =
            canvas.getContext("2d");

        ctx.clearRect(
            0,
            0,
            canvas.width,
            canvas.height
        );

        const rows =
            data.length;

        const cols =
            Array.isArray(data[0])
                ? data[0].length
                : 0;

        if (rows > 0 && cols > 0) {

            const scaleX =
                canvas.width / cols;

            const scaleY =
                canvas.height / rows;

            for (
                let y = 0;
                y < rows;
                y++
            ) {

                for (
                    let x = 0;
                    x < cols;
                    x++
                ) {

                    const pixel =
                        data[y][x];

                    if (!pixel) {
                        continue;
                    }

                    let color =
                        "#ffffff";

                    if (
                        typeof pixel ===
                        "string"
                    ) {

                        color = pixel;

                    } else if (
                        Array.isArray(pixel)
                    ) {

                        if (
                            pixel.length >= 3
                        ) {

                            color =
                                `rgb(
                                    ${pixel[0]},
                                    ${pixel[1]},
                                    ${pixel[2]}
                                )`;

                        }

                    }

                    ctx.fillStyle =
                        color;

                    ctx.fillRect(
                        Math.floor(
                            x * scaleX
                        ),
                        Math.floor(
                            y * scaleY
                        ),
                        Math.ceil(
                            scaleX
                        ),
                        Math.ceil(
                            scaleY
                        )
                    );

                }

            }

        }

        wrapper.appendChild(canvas);

        return wrapper;

    }


    /*
       Empty preview if no visual data
       exists in the JSON.
    */

    const empty =
        document.createElement("div");

    empty.textContent =
        getFaceName(face);

    empty.style.display =
        "flex";

    empty.style.alignItems =
        "center";

    empty.style.justifyContent =
        "center";

    empty.style.width =
        "100%";

    empty.style.height =
        "100%";

    wrapper.appendChild(empty);

    return wrapper;

}


/* =========================================================
   RENDER FACE LIST
   ========================================================= */

function renderFaces() {

    const container =
        $("faces");

    if (!container) {
        console.warn(
            "No #faces element found."
        );
        return;
    }

    container.innerHTML = "";

    faces.forEach(
        function (face, index) {

            const card =
                document.createElement("div");

            card.className =
                "face-card";

            card.dataset.index =
                index;


            const preview =
                createLedPreview(face);

            preview.classList.add(
                "face-preview"
            );


            const name =
                document.createElement("div");

            name.className =
                "face-name";

            name.textContent =
                getFaceName(face);


            card.appendChild(
                preview
            );

            card.appendChild(
                name
            );


            card.addEventListener(
                "click",
                function () {

                    selectFace(index);

                }
            );


            container.appendChild(
                card
            );

        }
    );

    resizeAllProtogenImages();

}


/* =========================================================
   SELECT FACE
   ========================================================= */

function selectFace(index) {

    if (
        index < 0 ||
        index >= faces.length
    ) {
        return;
    }

    currentFace =
        faces[index];

    console.log(
        "Selected face:",
        getFaceName(currentFace)
    );

    document
        .querySelectorAll(
            ".face-card"
        )
        .forEach(
            card => {

                card.classList.remove(
                    "selected"
                );

            }
        );

    const selected =
        document.querySelector(
            `.face-card[data-index="${index}"]`
        );

    if (selected) {

        selected.classList.add(
            "selected"
        );

    }

    updateCurrentFaceDisplay();

    if (connected) {

        sendFaceToProtogen(
            currentFace
        );

    }

}


/* =========================================================
   CURRENT FACE DISPLAY
   ========================================================= */

function updateCurrentFaceDisplay() {

    const name =
        $("current-face-name");

    if (name) {

        name.textContent =
            currentFace
                ? getFaceName(currentFace)
                : "None";

    }


    const preview =
        $("current-face-preview");

    if (!preview) {
        return;
    }

    preview.innerHTML = "";

    if (!currentFace) {
        return;
    }

    preview.appendChild(
        createLedPreview(
            currentFace
        )
    );

    resizeAllProtogenImages();

}


/* =========================================================
   SEND FACE TO PROTOGEN
   ========================================================= */

function sendFaceToProtogen(face) {

    if (!face) {
        return;
    }

    /*
       Bluetooth / ESP32 sending can be connected
       here later.

       The website still works in viewing mode
       without an ESP32.
    */

    console.log(
        "Sending face:",
        getFaceName(face)
    );

}


/* =========================================================
   CONNECTION STATUS
   ========================================================= */

function setConnectionStatus(
    state,
    text
) {

    const dot =
        $("connection-dot");

    const label =
        $("connection-status");

    if (dot) {

        dot.classList.remove(
            "red",
            "orange",
            "green"
        );

        if (state === "connected") {

            dot.classList.add(
                "green"
            );

        } else if (
            state === "viewing"
        ) {

            dot.classList.add(
                "orange"
            );

        } else {

            dot.classList.add(
                "red"
            );

        }

    }

    if (label) {

        label.textContent =
            text ||
            (
                state === "connected"
                    ? "Connected"
                    : state === "viewing"
                        ? "Viewing mode"
                        : "Not connected"
            );

    }

}


/* =========================================================
   VIEWING MODE
   ========================================================= */

function enterViewingMode() {

    connected = false;

    currentMode =
        "viewing";

    setConnectionStatus(
        "viewing",
        "Viewing mode"
    );

}


/* =========================================================
   DISCONNECTED
   ========================================================= */

function setDisconnected() {

    connected = false;

    currentMode =
        "camera";

    setConnectionStatus(
        "disconnected",
        "Not connected"
    );

}


/* =========================================================
   CONNECTED
   ========================================================= */

function setConnected() {

    connected = true;

    currentMode =
        "camera";

    setConnectionStatus(
        "connected",
        "Connected"
    );

}


/* =========================================================
   MODE SELECTION
   ========================================================= */

function setMode(mode) {

    currentMode =
        mode;

    document
        .querySelectorAll(
            "[data-mode]"
        )
        .forEach(
            element => {

                element.classList.toggle(
                    "active",
                    element.dataset.mode ===
                    mode
                );

            }
        );

    console.log(
        "Mode:",
        mode
    );

}


/* =========================================================
   FILE INPUT
   ========================================================= */

function setupFileInput() {

    const input =
        $("file-input");

    if (!input) {
        return;
    }

    safeOn(
        "file-input",
        "change",
        function (event) {

            const files =
                event.target.files;

            if (
                !files ||
                files.length === 0
            ) {

                selectedFile =
                    null;

                return;

            }

            selectedFile =
                files[0];

            console.log(
                "Selected file:",
                selectedFile.name
            );

        }
    );

}


/* =========================================================
   PNG PREVIEW FROM FILE
   ========================================================= */

function previewSelectedPNG(
    file,
    imageElement
) {

    if (
        !file ||
        !imageElement
    ) {
        return;
    }

    if (
        !file.type.startsWith(
            "image/"
        )
    ) {

        return;

    }

    const reader =
        new FileReader();

    reader.onload =
        function () {

            imageElement.src =
                reader.result;

            sizeProtogenImage(
                imageElement
            );

        };

    reader.readAsDataURL(
        file
    );

}


/* =========================================================
   DRAG & DROP
   ========================================================= */

function setupDragDrop() {

    const area =
        $("upload-area");

    if (!area) {
        return;
    }

    area.addEventListener(
        "dragover",
        function (event) {

            event.preventDefault();

            area.classList.add(
                "dragging"
            );

        }
    );

    area.addEventListener(
        "dragleave",
        function () {

            area.classList.remove(
                "dragging"
            );

        }
    );

    area.addEventListener(
        "drop",
        function (event) {

            event.preventDefault();

            area.classList.remove(
                "dragging"
            );

            const dropped =
                event.dataTransfer.files;

            if (
                !dropped ||
                dropped.length === 0
            ) {
                return;
            }

            selectedFile =
                dropped[0];

            console.log(
                "Dropped:",
                selectedFile.name
            );

        }
    );

}


/* =========================================================
   BUTTON SETUP
   ========================================================= */

function setupButtons() {

    safeOn(
        "view-faces",
        "click",
        function () {

            enterViewingMode();

            const facesSection =
                $("faces-section");

            if (facesSection) {

                facesSection.style.display =
                    "block";

            }

        }
    );


    safeOn(
        "connect-button",
        "click",
        function () {

            /*
               Temporary browser-side connection state.

               Replace with the actual ESP32 Bluetooth
               connection once the hardware is ready.
            */

            setConnected();

        }
    );


    safeOn(
        "disconnect-button",
        "click",
        function () {

            setDisconnected();

        }
    );


    safeOn(
        "camera-mode",
        "click",
        function () {

            setMode(
                "camera"
            );

        }
    );


    safeOn(
        "manual-mode",
        "click",
        function () {

            setMode(
                "manual"
            );

        }
    );


    safeOn(
        "upload-button",
        "click",
        function () {

            openUploadPanel();

        }
    );

}


/* =========================================================
   UPLOAD PANEL
   ========================================================= */

function openUploadPanel() {

    const panel =
        $("upload-panel");

    if (!panel) {
        return;
    }

    panel.style.display =
        "block";

}


/* =========================================================
   UPLOAD PIN
   ========================================================= */

function checkUploadPin() {

    const pinInput =
        $("upload-pin");

    if (!pinInput) {
        return false;
    }

    const pin =
        pinInput.value.trim();

    if (pin === "1010") {

        const uploadArea =
            $("upload-area");

        if (uploadArea) {

            uploadArea.style.display =
                "block";

        }

        return true;

    }

    alert(
        "Incorrect passcode."
    );

    return false;

}


/* =========================================================
   ENTER KEY FOR PIN
   ========================================================= */

function setupPin() {

    safeOn(
        "upload-pin",
        "keydown",
        function (event) {

            if (
                event.key ===
                "Enter"
            ) {

                checkUploadPin();

            }

        }
    );


    safeOn(
        "pin-submit",
        "click",
        function () {

            checkUploadPin();

        }
    );

}


/* =========================================================
   PROTOGEN NAME
   ========================================================= */

function setupProtogenName() {

    const input =
        $("protogen-name");

    if (!input) {
        return;
    }

    input.addEventListener(
        "input",
        function () {

            const name =
                input.value.trim();

            localStorage.setItem(
                "protogenName",
                name
            );

        }
    );


    const saved =
        localStorage.getItem(
            "protogenName"
        );

    if (saved) {

        input.value =
            saved;

    }

}


/* =========================================================
   LOAD SAVED PROTOGEN NAME
   ========================================================= */

function getProtogenName() {

    return (
        localStorage.getItem(
            "protogenName"
        ) ||
        "My Protogen"
    );

}


/* =========================================================
   CONNECTION NAME DISPLAY
   ========================================================= */

function updateProtogenNameDisplay() {

    const element =
        $("connected-protogen-name");

    if (!element) {
        return;
    }

    element.textContent =
        getProtogenName();

}


/* =========================================================
   KEYBOARD SHORTCUTS
   ========================================================= */

function setupKeyboard() {

    document.addEventListener(
        "keydown",
        function (event) {

            if (
                event.key ===
                "Escape"
            ) {

                const panel =
                    $("upload-panel");

                if (panel) {

                    panel.style.display =
                        "none";

                }

            }

        }
    );

}


/* =========================================================
   INITIALIZE
   ========================================================= */

async function init() {

    console.log(
        "Protogen Control starting..."
    );

    initPreviewSizing();

    setupFileInput();

    setupDragDrop();

    setupButtons();

    setupPin();

    setupProtogenName();

    updateProtogenNameDisplay();

    setupKeyboard();

    setDisconnected();

    await loadFaces();

    resizeAllProtogenImages();

    console.log(
        "Protogen Control ready."
    );

}


/* =========================================================
   START
   ========================================================= */

if (
    document.readyState ===
    "loading"
) {

    document.addEventListener(
        "DOMContentLoaded",
        init
    );

} else {

    init();

}