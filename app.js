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
   PAGES
   ========================================================= */

const pageInfo = {

    home: [
        "Protogen Control",
        "Connect your Protogen to begin"
    ],

    faces: [
        "Face Library",
        "Browse your saved faces"
    ],

    control: [
        "Control Panel",
        "Control your connected Protogen"
    ],

    manual: [
        "Manual Select",
        "Choose a face manually"
    ],

    camera: [
        "Camera Expressions",
        "Expression detection"
    ],

    upload: [
        "Upload Project",
        "Upload faces.json to the cloud"
    ]

};


function showPage(page) {

    document
        .querySelectorAll(".page")
        .forEach(element => {

            element.classList.remove(
                "active"
            );

        });


    const target =
        $(`page-${page}`);


    if (!target) {
        console.warn(
            "Page missing:",
            page
        );

        return;
    }


    target.classList.add(
        "active"
    );


    document
        .querySelectorAll(".nav-button")
        .forEach(button => {

            button.classList.toggle(
                "active",
                button.dataset.page === page
            );

        });


    if (pageInfo[page]) {

        $("pageTitle").textContent =
            pageInfo[page][0];

        $("pageSubtitle").textContent =
            pageInfo[page][1];

    }

}


/* =========================================================
   NAVIGATION
   ========================================================= */

document.addEventListener(
    "click",
    event => {

        const button =
            event.target.closest(
                "[data-page]"
            );


        if (!button)
            return;


        if (
            button.classList.contains(
                "connected-only"
            ) &&
            !connected
        ) {

            showPage("home");

            return;

        }


        showPage(
            button.dataset.page
        );

    }
);


/* =========================================================
   CONNECTION UI
   ========================================================= */

function setConnectionState(
    state,
    name = "Protogen"
) {

    connected =
        state === "connected";


    const connectionIcon =
        $("connectionIcon");

    const connectionText =
        $("connectionText");

    const topDot =
        $("topStatusDot");

    const topText =
        $("topStatusText");

    const deviceName =
        $("deviceName");

    const welcomeName =
        $("welcomeDeviceName");

    const disconnected =
        $("homeDisconnected");

    const connectedHome =
        $("homeConnected");


    if (state === "connected") {

        if (connectionIcon)
            connectionIcon.src =
                "connected.png";

        if (connectionText)
            connectionText.textContent =
                "Connected";

        if (topDot)
            topDot.className =
                "status-dot green";

        if (topText)
            topText.textContent =
                "Connected";

        if (deviceName)
            deviceName.textContent =
                name;

        if (welcomeName)
            welcomeName.textContent =
                name;

        disconnected?.classList.add(
            "hidden"
        );

        connectedHome?.classList.remove(
            "hidden"
        );

    }

    else if (state === "viewing") {

        if (connectionIcon)
            connectionIcon.src =
                "disconnected.png";

        if (connectionText)
            connectionText.textContent =
                "Viewing mode";

        if (topDot)
            topDot.className =
                "status-dot orange";

        if (topText)
            topText.textContent =
                "Viewing mode";

        if (deviceName)
            deviceName.textContent =
                "No Protogen";

        disconnected?.classList.remove(
            "hidden"
        );

        connectedHome?.classList.add(
            "hidden"
        );

    }

    else {

        if (connectionIcon)
            connectionIcon.src =
                "disconnected.png";

        if (connectionText)
            connectionText.textContent =
                "Not connected";

        if (topDot)
            topDot.className =
                "status-dot red";

        if (topText)
            topText.textContent =
                "Not connected";

        if (deviceName)
            deviceName.textContent =
                "No Protogen";

        disconnected?.classList.remove(
            "hidden"
        );

        connectedHome?.classList.add(
            "hidden"
        );

    }

}


/* =========================================================
   FACE NAME
   ========================================================= */

function faceName(face) {

    if (!face)
        return "Unknown";

    return (
        face.name ||
        face.Name ||
        face.id ||
        "Unnamed Face"
    );

}


/* =========================================================
   GET FACE PIXELS
   ========================================================= */

function getPixels(face) {

    if (!face)
        return null;


    if (
        Array.isArray(face.pixels)
    )
        return face.pixels;


    if (
        Array.isArray(face.leds)
    )
        return face.leds;


    if (
        Array.isArray(face.matrix)
    )
        return face.matrix;


    if (
        Array.isArray(face.data)
    )
        return face.data;


    /*
       Support the editor format:

       face
       -> animations
       -> Idle
       -> frames
       -> frame
    */

    if (
        face.animations &&
        typeof face.animations === "object"
    ) {

        const firstAnimation =
            Object.values(
                face.animations
            )[0];


        if (
            firstAnimation &&
            Array.isArray(
                firstAnimation.frames
            )
        ) {

            return firstAnimation.frames[0];

        }

    }


    return null;

}


/* =========================================================
   PROCESS JSON
   ========================================================= */

function processFaceData(data) {

    if (!data) {

        faces = [];

        renderAllFaces();

        return;

    }


    /*
       Standard format:

       {
         "faces": {
           "Idle": {...},
           "Happy": {...}
         }
       }
    */

    if (
        data.faces &&
        !Array.isArray(data.faces) &&
        typeof data.faces === "object"
    ) {

        faces =
            Object.entries(
                data.faces
            ).map(
                ([name, value]) => {

                    return {
                        name,
                        ...(value || {})
                    };

                }
            );

    }

    else if (
        Array.isArray(data.faces)
    ) {

        faces =
            data.faces;

    }

    else if (
        Array.isArray(data)
    ) {

        faces =
            data;

    }

    else {

        faces =
            Object.entries(data)
                .filter(
                    ([, value]) =>
                        value &&
                        typeof value === "object"
                )
                .map(
                    ([name, value]) => {

                        return {
                            name,
                            ...(value || {})
                        };

                    }
                );

    }


    faces =
        faces.map(
            (face, index) => {

                return {

                    ...face,

                    name:
                        faceName(face) ||
                        `Face ${index + 1}`

                };

            }
        );


    console.log(
        `Loaded ${faces.length} faces`
    );


    renderAllFaces();


    if (faces.length > 0) {

        const idle =
            faces.find(
                face =>
                    faceName(face)
                        .toLowerCase() ===
                    "idle"
            );


        setCurrentFace(
            idle || faces[0]
        );

    }

}


/* =========================================================
   LOCAL faces.json
   ========================================================= */

async function loadLocalFaces() {

    try {

        const response =
            await fetch(
                "faces.json?cache=" +
                Date.now()
            );


        if (!response.ok)
            throw new Error(
                `HTTP ${response.status}`
            );


        const data =
            await response.json();


        processFaceData(
            data
        );


        return true;

    }

    catch (error) {

        console.warn(
            "No local faces.json:",
            error.message
        );

        return false;

    }

}


/* =========================================================
   SUPABASE
   ========================================================= */

function getSupabaseConfig() {

    /*
       Supports BOTH:

       const SUPABASE_URL = "...";
       const SUPABASE_ANON_KEY = "...";

       and:

       window.SUPABASE_URL = "...";
       window.SUPABASE_ANON_KEY = "...";
    */

    const url =
        window.SUPABASE_URL ||
        (
            typeof SUPABASE_URL !==
            "undefined"
                ? SUPABASE_URL
                : ""
        );


    const key =
        window.SUPABASE_ANON_KEY ||
        (
            typeof SUPABASE_ANON_KEY !==
            "undefined"
                ? SUPABASE_ANON_KEY
                : ""
        );


    return {
        url,
        key
    };

}


/* =========================================================
   SUPABASE REQUEST
   ========================================================= */

async function supabaseRequest(
    path,
    options = {}
) {

    const {
        url,
        key
    } =
        getSupabaseConfig();


    if (!url)
        throw new Error(
            "SUPABASE_URL is not defined"
        );


    if (!key)
        throw new Error(
            "SUPABASE_ANON_KEY is not defined"
        );


    const response =
        await fetch(
            url +
            "/rest/v1/" +
            path,
            {

                ...options,

                headers: {

                    "apikey":
                        key,

                    "Authorization":
                        "Bearer " + key,

                    "Content-Type":
                        "application/json",

                    ...(options.headers || {})

                }

            }
        );


    const text =
        await response.text();


    if (!response.ok) {

        let message =
            text;


        try {

            const json =
                JSON.parse(text);

            message =
                json.message ||
                json.error ||
                text;

        }

        catch {

        }


        throw new Error(
            message ||
            `Supabase HTTP ${response.status}`
        );

    }


    if (!text)
        return null;


    return JSON.parse(text);

}


/* =========================================================
   CLOUD LOAD
   ========================================================= */

async function loadCloudFaces() {

    /*
       IMPORTANT:

       This is intentionally disabled until
       your actual Supabase table name is confirmed.

       Otherwise the website can produce:
       "Could not find the table in the schema cache."
    */

    console.log(
        "Cloud loading waiting for Supabase table configuration."
    );

    return false;

}


/* =========================================================
   LOAD FACES
   ========================================================= */

async function loadFaces() {

    const loaded =
        await loadLocalFaces();


    if (loaded)
        return;


    await loadCloudFaces();

}


/* =========================================================
   LED PREVIEW
   ========================================================= */

function makeLedPreview(face) {

    const wrapper =
        document.createElement(
            "div"
        );


    const pixels =
        getPixels(face);


    if (!pixels) {

        wrapper.innerHTML = `
            <span style="
                color:#66707c;
                font-size:11px;
            ">
                LED preview unavailable
            </span>
        `;

        return wrapper;

    }


    let rows = [];


    let width =
        Number(face.width) ||
        Number(face.cols) ||
        64;


    let height =
        Number(face.height) ||
        Number(face.rows) ||
        32;


    /*
       RGB frame:

       [
         [[255,255,255], ...],
         ...
       ]
    */


    if (
        Array.isArray(pixels) &&
        Array.isArray(pixels[0])
    ) {

        /*
           2D matrix
        */

        rows =
            pixels;

        height =
            rows.length;

        width =
            Math.max(
                ...rows.map(
                    row =>
                        Array.isArray(row)
                            ? row.length
                            : 0
                )
            );

    }

    else {

        /*
           Flat array
        */

        for (
            let y = 0;
            y < height;
            y++
        ) {

            rows.push(
                pixels.slice(
                    y * width,
                    (y + 1) * width
                )
            );

        }

    }


    const matrix =
        document.createElement(
            "div"
        );


    matrix.className =
        "led-matrix";


    matrix.style.gridTemplateColumns =
        `repeat(${width}, 1fr)`;


    /*
       Don't render an enormous 64x32
       preview at full size.
    */

    const scale =
        Math.min(
            4,
            360 / width
        );


    const pixelSize =
        Math.max(
            2,
            Math.floor(scale)
        );


    for (
        let y = 0;
        y < height;
        y++
    ) {

        for (
            let x = 0;
            x < width;
            x++
        ) {

            const pixel =
                document.createElement(
                    "div"
                );


            pixel.className =
                "led-pixel";


            pixel.style.width =
                pixelSize + "px";


            pixel.style.height =
                pixelSize + "px";


            const value =
                rows[y]?.[x];


            let brightness = 0;


            if (
                Array.isArray(value)
            ) {

                const r =
                    Number(value[0]) || 0;

                const g =
                    Number(value[1]) || 0;

                const b =
                    Number(value[2]) || 0;


                brightness =
                    r + g + b;

            }

            else if (
                value === true ||
                value === 1 ||
                value === "1"
            ) {

                brightness =
                    255;

            }


            if (brightness > 0) {

                pixel.classList.add(
                    "on"
                );


                if (
                    Array.isArray(value)
                ) {

                    const r =
                        Number(value[0]) || 0;

                    const g =
                        Number(value[1]) || 0;

                    const b =
                        Number(value[2]) || 0;


                    pixel.style.background =
                        `rgb(${r},${g},${b})`;


                    pixel.style.boxShadow =
                        `0 0 5px rgb(${r},${g},${b})`;

                }

            }


            matrix.appendChild(
                pixel
            );

        }

    }


    wrapper.appendChild(
        matrix
    );


    return wrapper;

}


/* =========================================================
   FACE CARD
   ========================================================= */

function createFaceCard(face, manual = false) {

    const card =
        document.createElement(
            "div"
        );


    card.className =
        "face-card";


    const preview =
        document.createElement(
            "div"
        );


    preview.className =
        "face-card-preview";


    preview.appendChild(
        makeLedPreview(face)
    );


    card.appendChild(
        preview
    );


    const name =
        document.createElement(
            "div"
        );


    name.className =
        "face-card-name";


    name.textContent =
        faceName(face);


    card.appendChild(
        name
    );


    if (face.description) {

        const description =
            document.createElement(
                "div"
            );


        description.className =
            "face-card-description";


        description.textContent =
            face.description;


        card.appendChild(
            description
        );

    }


    card.addEventListener(
        "click",
        () => {

            if (manual) {

                setCurrentFace(
                    face
                );

                sendFaceToProtogen(
                    face
                );

            }

            else {

                openFaceModal(
                    face
                );

            }

        }
    );


    return card;

}


/* =========================================================
   RENDER
   ========================================================= */

function renderFaces() {

    const grid =
        $("faceGrid");


    if (!grid)
        return;


    grid.innerHTML = "";


    if (!faces.length) {

        grid.innerHTML = `
            <div class="panel">
                No faces found.
                Upload or load your faces.json.
            </div>
        `;

        return;

    }


    faces.forEach(
        face => {

            grid.appendChild(
                createFaceCard(
                    face,
                    false
                )
            );

        }
    );

}


function renderManualFaces() {

    const grid =
        $("manualGrid");


    if (!grid)
        return;


    grid.innerHTML = "";


    if (!faces.length) {

        grid.innerHTML = `
            <div class="panel">
                No faces found.
            </div>
        `;

        return;

    }


    faces.forEach(
        face => {

            grid.appendChild(
                createFaceCard(
                    face,
                    true
                )
            );

        }
    );

}


function renderAllFaces() {

    renderFaces();

    renderManualFaces();

}


/* =========================================================
   CURRENT FACE
   ========================================================= */

function setCurrentFace(face) {

    if (!face)
        return;


    currentFace =
        face;


    const name =
        faceName(face);


    if ($("currentFaceName"))
        $("currentFaceName").textContent =
            name;


    if ($("cameraExpression"))
        $("cameraExpression").textContent =
            name;


    const currentPreview =
        $("currentFacePreview");


    if (currentPreview) {

        currentPreview.innerHTML = "";

        currentPreview.appendChild(
            makeLedPreview(face)
        );

    }


    const cameraPreview =
        $("cameraPreview");


    if (cameraPreview) {

        cameraPreview.innerHTML = "";

        cameraPreview.appendChild(
            makeLedPreview(face)
        );

    }

}


/* =========================================================
   MODAL
   ========================================================= */

function openFaceModal(face) {

    currentFace =
        face;


    if ($("modalName"))
        $("modalName").textContent =
            faceName(face);


    const preview =
        $("modalPreview");


    if (preview) {

        preview.innerHTML = "";

        preview.appendChild(
            makeLedPreview(face)
        );

    }


    $("modal")?.classList.remove(
        "hidden"
    );

}


safeOn(
    "closeModal",
    "click",
    () => {

        $("modal")?.classList.add(
            "hidden"
        );

    }
);


document.addEventListener(
    "click",
    event => {

        if (
            event.target.classList.contains(
                "modal-background"
            )
        ) {

            $("modal")?.classList.add(
                "hidden"
            );

        }

    }
);


safeOn(
    "useFace",
    "click",
    () => {

        if (!currentFace)
            return;


        setCurrentFace(
            currentFace
        );


        sendFaceToProtogen(
            currentFace
        );


        $("modal")?.classList.add(
            "hidden"
        );

    }
);


/* =========================================================
   MODES
   ========================================================= */

safeOn(
    "cameraMode",
    "click",
    () => {

        currentMode =
            "camera";


        $("cameraMode")
            ?.classList.add(
                "active"
            );


        $("manualMode")
            ?.classList.remove(
                "active"
            );


        if ($("modeText"))
            $("modeText").textContent =
                "Camera mode active.";


        sendModeToProtogen(
            "camera"
        );

    }
);


safeOn(
    "manualMode",
    "click",
    () => {

        currentMode =
            "manual";


        $("manualMode")
            ?.classList.add(
                "active"
            );


        $("cameraMode")
            ?.classList.remove(
                "active"
            );


        if ($("modeText"))
            $("modeText").textContent =
                "Manual mode active.";


        sendModeToProtogen(
            "manual"
        );

    }
);


/* =========================================================
   ESP32 PLACEHOLDERS
   ========================================================= */

function sendFaceToProtogen(face) {

    console.log(
        "Would send face to ESP32:",
        faceName(face)
    );

}


function sendModeToProtogen(mode) {

    console.log(
        "Would send mode to ESP32:",
        mode
    );

}


/* =========================================================
   FILE SELECT
   ========================================================= */

safeOn(
    "faceFile",
    "change",
    async event => {

        selectedFile =
            event.target.files?.[0] ||
            null;


        if (!selectedFile) {

            $("fileName").textContent =
                "No file chosen";

            $("faceCount").textContent =
                "No file selected.";

            return;

        }


        $("fileName").textContent =
            selectedFile.name;


        try {

            const text =
                await selectedFile.text();


            const data =
                JSON.parse(text);


            let tempFaces = [];


            if (
                data.faces &&
                typeof data.faces === "object" &&
                !Array.isArray(data.faces)
            ) {

                tempFaces =
                    Object.values(
                        data.faces
                    );

            }

            else if (
                Array.isArray(data.faces)
            ) {

                tempFaces =
                    data.faces;

            }

            else if (
                Array.isArray(data)
            ) {

                tempFaces =
                    data;

            }


            $("faceCount").textContent =
                `${selectedFile.name} — ${tempFaces.length} faces found.`;

        }

        catch (error) {

            $("faceCount").textContent =
                "Invalid faces.json";

            console.error(
                error
            );

        }

    }
);


/* =========================================================
   UPLOAD
   ========================================================= */

safeOn(
    "uploadButton",
    "click",
    uploadProject
);


async function uploadProject() {

    const status =
        $("uploadStatus");


    status.textContent =
        "";


    if (!selectedFile) {

        status.textContent =
            "Choose faces.json first.";

        return;

    }


    const pin =
        $("uploadPin")
            ?.value
            .trim();


    if (pin !== "1010") {

        status.textContent =
            "Incorrect upload code.";

        return;

    }


    /*
       First parse the file.
    */

    let data;


    try {

        status.textContent =
            "Reading faces.json...";


        data =
            JSON.parse(
                await selectedFile.text()
            );

    }

    catch (error) {

        status.textContent =
            "Invalid JSON file.";

        return;

    }


    /*
       Check Supabase config.
    */

    const config =
        getSupabaseConfig();


    if (!config.url) {

        status.textContent =
            "SUPABASE_URL is missing from config.js.";

        return;

    }


    if (!config.key) {

        status.textContent =
            "SUPABASE_ANON_KEY is missing from config.js.";

        return;

    }


    /*
       The actual cloud table is intentionally
       NOT guessed.

       This prevents the old:
       "Could not find the table in the schema cache"
       problem.
    */

    status.textContent =
        "Cloud connection is configured, but the Supabase table still needs to be configured in app.js.";

    console.warn(
        "faces.json parsed successfully.",
        data
    );

}


/* =========================================================
   RELOAD
   ========================================================= */

safeOn(
    "reloadFaces",
    "click",
    loadFaces
);


/* =========================================================
   SETTINGS
   ========================================================= */

safeOn(
    "settingsButton",
    "click",
    () => {

        alert(
            "Protogen Control Settings\n\n" +
            "ESP32 Bluetooth controls will be added here."
        );

    }
);


/* =========================================================
   START
   ========================================================= */

setConnectionState(
    "viewing"
);


showPage(
    "home"
);


loadFaces();