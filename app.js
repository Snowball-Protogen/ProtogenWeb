"use strict";

/*
============================================================
PROTOGEN CONTROL
============================================================

Website side only.

The ESP32 will eventually handle:
- Camera expressions
- Bluetooth connection
- LED control
- Boot animation
- Battery reporting
- Signal reporting
- Latency reporting

This website handles:
- Face library
- Manual face selection
- Settings
- Protogen naming
- Cloud project loading
- Viewing mode
- Connected control panel

============================================================
*/


// ============================================================
// SUPABASE
// ============================================================

const SUPABASE_REST =
    SUPABASE_URL + "/rest/v1";

const SUPABASE_HEADERS = {
    "apikey": SUPABASE_ANON_KEY,
    "Authorization":
        "Bearer " + SUPABASE_ANON_KEY,
    "Content-Type":
        "application/json"
};


// ============================================================
// STATE
// ============================================================

let faces = [];

let selectedFace = null;

let connected = false;

let viewingMode = false;

let controlMode = "camera";

let protogenName =
    localStorage.getItem(
        "protogenName"
    ) || "My Protogen";


// ============================================================
// DOM HELPERS
// ============================================================

function $(id) {

    return document.getElementById(id);
}


function show(id) {

    $(id).classList.remove(
        "hidden"
    );
}


function hide(id) {

    $(id).classList.add(
        "hidden"
    );
}


function toast(message) {

    const element = $("toast");

    element.textContent =
        message;

    element.classList.add(
        "show"
    );

    setTimeout(() => {

        element.classList.remove(
            "show"
        );

    }, 2500);
}


// ============================================================
// CONNECTION STATUS
// ============================================================

function setStatus(
    state
) {

    const dot =
        $("connection-dot");

    const text =
        $("connection-text");

    dot.className =
        "dot";

    if (
        state === "connected"
    ) {

        dot.classList.add(
            "green"
        );

        text.textContent =
            "Connected";

    } else if (
        state === "viewing"
    ) {

        dot.classList.add(
            "orange"
        );

        text.textContent =
            "Viewing mode";

    } else {

        dot.classList.add(
            "red"
        );

        text.textContent =
            "Not connected";
    }
}


// ============================================================
// PAGE NAVIGATION
// ============================================================

function showOnly(
    page
) {

    const pages = [

        "not-connected",
        "viewing-mode",
        "face-preview-page",
        "control-panel"

    ];

    for (
        const id of pages
    ) {

        hide(id);
    }

    show(page);
}


// ============================================================
// SUPABASE REQUEST
// ============================================================

async function supabaseGet(
    table
) {

    const response =
        await fetch(
            SUPABASE_REST +
            "/" +
            table,
            {
                method: "GET",
                headers:
                    SUPABASE_HEADERS
            }
        );

    if (!response.ok) {

        throw new Error(
            await response.text()
        );
    }

    return await response.json();
}


// ============================================================
// LOAD FACES
// ============================================================

async function loadFaces() {

    try {

        /*
        Expected table:

        faces

        Columns:
        id
        name
        description
        data
        */

        const data =
            await supabaseGet(
                "faces?select=*"
            );

        faces =
            Array.isArray(data)
                ? data
                : [];

        renderFaceList();

        renderManualList();

        updateDefaultFaceList();

        toast(
            faces.length +
            " faces loaded"
        );

    } catch (error) {

        console.error(
            error
        );

        /*
        If Supabase isn't configured yet,
        don't destroy the UI.
        */

        faces = [];

        renderFaceList();

        renderManualList();

        toast(
            "Cloud faces could not be loaded"
        );
    }
}


// ============================================================
// FACE NAME
// ============================================================

function faceName(
    face
) {

    return (
        face.name ||
        "Unnamed Face"
    );
}


// ============================================================
// FACE DATA
// ============================================================

function faceData(
    face
) {

    if (
        typeof face.data ===
        "string"
    ) {

        try {

            return JSON.parse(
                face.data
            );

        } catch {

            return null;
        }
    }

    return face.data || null;
}


// ============================================================
// FACE CANVAS
// ============================================================

function drawFace(
    canvas,
    face,
    mirror = false
) {

    const ctx =
        canvas.getContext(
            "2d"
        );

    ctx.clearRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    ctx.fillStyle =
        "#000";

    ctx.fillRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    const data =
        faceData(face);

    /*
    Supports a simple data format:

    {
        "width": 64,
        "height": 32,
        "pixels": [
            [r,g,b],
            ...
        ]
    }

    It also tries to handle:

    {
        "frames": [...]
    }

    */

    let pixels = null;

    let width = 64;

    let height = 32;


    if (
        data &&
        Array.isArray(
            data.pixels
        )
    ) {

        pixels =
            data.pixels;

        width =
            data.width ||
            64;

        height =
            data.height ||
            32;

    } else if (
        data &&
        Array.isArray(
            data.frames
        ) &&
        data.frames.length
    ) {

        const frame =
            data.frames[0];

        if (
            Array.isArray(frame)
        ) {

            pixels =
                frame;

            height =
                frame.length;

            width =
                frame[0]?.length ||
                64;
        }
    }


    if (!pixels) {

        /*
        Placeholder when the exact
        face format isn't available.
        */

        ctx.fillStyle =
            "#151c26";

        ctx.fillRect(
            0,
            0,
            canvas.width,
            canvas.height
        );

        ctx.fillStyle =
            "#4da3ff";

        ctx.font =
            "bold 18px Arial";

        ctx.textAlign =
            "center";

        ctx.textBaseline =
            "middle";

        ctx.fillText(
            faceName(face),
            canvas.width / 2,
            canvas.height / 2
        );

        return;
    }


    const pixelW =
        canvas.width /
        width;

    const pixelH =
        canvas.height /
        height;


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

            const sourceX =
                mirror
                    ? width - 1 - x
                    : x;

            const pixel =
                pixels[y]?.[sourceX];

            if (
                !Array.isArray(
                    pixel
                ) ||
                pixel.length < 3
            ) {

                continue;
            }

            const r =
                Number(pixel[0]) || 0;

            const g =
                Number(pixel[1]) || 0;

            const b =
                Number(pixel[2]) || 0;

            if (
                r === 0 &&
                g === 0 &&
                b === 0
            ) {

                continue;
            }

            ctx.fillStyle =
                `rgb(${r},${g},${b})`;

            ctx.fillRect(
                x * pixelW,
                y * pixelH,
                Math.ceil(pixelW),
                Math.ceil(pixelH)
            );
        }
    }
}


// ============================================================
// RENDER FACE LIST
// ============================================================

function renderFaceList(
    filter = ""
) {

    const container =
        $("face-list");

    container.innerHTML =
        "";

    const search =
        filter
            .trim()
            .toLowerCase();

    const filtered =
        faces.filter(
            face =>
                faceName(face)
                    .toLowerCase()
                    .includes(search)
        );


    if (
        filtered.length === 0
    ) {

        container.innerHTML = `
            <div class="card">
                No faces found.
            </div>
        `;

        return;
    }


    for (
        const face of filtered
    ) {

        const card =
            document.createElement(
                "div"
            );

        card.className =
            "face-card";

        const thumb =
            document.createElement(
                "div"
            );

        thumb.className =
            "face-thumb";


        const canvas =
            document.createElement(
                "canvas"
            );

        canvas.width =
            320;

        canvas.height =
            160;


        drawFace(
            canvas,
            face
        );


        thumb.appendChild(
            canvas
        );


        const title =
            document.createElement(
                "h3"
            );

        title.textContent =
            faceName(face);


        const description =
            document.createElement(
                "p"
            );

        description.textContent =
            face.description ||
            "Protogen face";


        card.appendChild(
            thumb
        );

        card.appendChild(
            title
        );

        card.appendChild(
            description
        );


        card.addEventListener(
            "click",
            () => {

                openFacePreview(
                    face
                );
            }
        );


        container.appendChild(
            card
        );
    }
}


// ============================================================
// MANUAL LIST
// ============================================================

function renderManualList(
    filter = ""
) {

    const container =
        $("manual-face-list");

    container.innerHTML =
        "";

    const search =
        filter
            .trim()
            .toLowerCase();


    const filtered =
        faces.filter(
            face =>
                faceName(face)
                    .toLowerCase()
                    .includes(search)
        );


    for (
        const face of filtered
    ) {

        const button =
            document.createElement(
                "button"
            );

        button.className =
            "manual-face";

        button.textContent =
            faceName(face);


        button.addEventListener(
            "click",
            () => {

                sendFace(
                    face
                );
            }
        );


        container.appendChild(
            button
        );
    }
}


// ============================================================
// FACE PREVIEW
// ============================================================

function openFacePreview(
    face
) {

    selectedFace =
        face;

    $("preview-face-name")
        .textContent =
        faceName(face);

    $("preview-face-description")
        .textContent =
        face.description ||
        "Face preview";


    const left =
        $("left-preview");

    const right =
        $("right-preview");


    drawFace(
        left,
        face,
        false
    );

    drawFace(
        right,
        face,
        true
    );


    showOnly(
        "face-preview-page"
    );

    setStatus(
        "viewing"
    );

    viewingMode =
        true;
}


// ============================================================
// SEND FACE
// ============================================================

function sendFace(
    face
) {

    if (!connected) {

        toast(
            "Connect your Protogen first"
        );

        return;
    }


    selectedFace =
        face;

    $("current-face")
        .textContent =
        faceName(face);


    /*
    ESP32 connection will eventually
    be placed here.

    Example future command:

    bluetooth.send({
        type: "face",
        name: face.name
    });

    */


    toast(
        "Sent " +
        faceName(face)
    );


    updateCurrentPreview(
        face
    );
}


// ============================================================
// CURRENT PREVIEW
// ============================================================

function updateCurrentPreview(
    face
) {

    const container =
        $("current-face-preview");

    container.innerHTML =
        "";

    const canvas =
        document.createElement(
            "canvas"
        );

    canvas.width =
        260;

    canvas.height =
        130;

    drawFace(
        canvas,
        face
    );

    container.appendChild(
        canvas
    );
}


// ============================================================
// DEFAULT FACE LIST
// ============================================================

function updateDefaultFaceList() {

    const select =
        $("default-face");

    select.innerHTML =
        "";

    for (
        const face of faces
    ) {

        const option =
            document.createElement(
                "option"
            );

        option.value =
            faceName(face);

        option.textContent =
            faceName(face);

        select.appendChild(
            option
        );
    }


    if (
        faces.length
    ) {

        select.value =
            localStorage.getItem(
                "defaultFace"
            ) ||
            faceName(faces[0]);
    }
}


// ============================================================
// PROTOGEN NAME
// ============================================================

function loadProtogenName() {

    $("protogen-name")
        .value =
        protogenName;

    $("connected-protogen-name")
        .textContent =
        protogenName;

    $("protogen-name-small")
        .textContent =
        connected
            ? protogenName
            : "No Protogen connected";
}


function saveProtogenName() {

    let name =
        $("protogen-name")
            .value
            .trim();

    if (!name) {

        name =
            "My Protogen";
    }

    protogenName =
        name;

    localStorage.setItem(
        "protogenName",
        name
    );


    loadProtogenName();

    /*
    Eventually send the name
    to the ESP32 and save it there.
    */


    toast(
        "Protogen name saved"
    );
}


// ============================================================
// MODE
// ============================================================

function setControlMode(
    mode
) {

    controlMode =
        mode;


    $("camera-mode")
        .classList.toggle(
            "active",
            mode === "camera"
        );

    $("manual-mode")
        .classList.toggle(
            "active",
            mode === "manual"
        );


    if (
        mode === "camera"
    ) {

        show(
            "camera-settings"
        );

        hide(
            "manual-section"
        );

        /*
        Future ESP32 command:

        setMode("camera")
        */

        toast(
            "Camera Expressions enabled"
        );

    } else {

        hide(
            "camera-settings"
        );

        show(
            "manual-section"
        );

        /*
        Future ESP32 command:

        setMode("manual")
        */

        toast(
            "Manual Select enabled"
        );
    }
}


// ============================================================
// UPLOAD MODAL
// ============================================================

function openUpload() {

    show(
        "upload-modal"
    );

    $("upload-pin")
        .value =
        "";

    hide(
        "upload-area"
    );

    $("upload-message")
        .textContent =
        "";
}


function closeUpload() {

    hide(
        "upload-modal"
    );
}


// ============================================================
// UPLOAD PASSCODE
// ============================================================

function unlockUpload() {

    const pin =
        $("upload-pin")
            .value;


    /*
    WARNING:

    This frontend check is only for
    the UI.

    A real secure upload system
    should validate 1010 on a
    backend/Edge Function.

    */

    if (
        pin === "1010"
    ) {

        show(
            "upload-area"
        );

        $("upload-message")
            .textContent =
            "Unlocked.";

    } else {

        $("upload-message")
            .textContent =
            "Incorrect passcode.";

        hide(
            "upload-area"
        );
    }
}


// ============================================================
// PROJECT FILE
// ============================================================

let selectedProject = null;


$("project-file")
    .addEventListener(
        "change",
        async event => {

            const file =
                event.target
                    .files[0];

            if (!file) {
                return;
            }


            try {

                const text =
                    await file.text();

                selectedProject =
                    JSON.parse(
                        text
                    );


                const projectFaces =
                    selectedProject.faces;


                let count = 0;


                if (
                    projectFaces &&
                    typeof projectFaces ===
                    "object"
                ) {

                    count =
                        Object.keys(
                            projectFaces
                        ).length;
                }


                $("upload-preview")
                    .textContent =
                    `Project loaded. ${count} faces found.`;

            } catch {

                selectedProject =
                    null;

                $("upload-preview")
                    .textContent =
                    "Invalid JSON file.";
            }
        }
    );


// ============================================================
// UPLOAD CLOUD
// ============================================================

async function uploadProject() {

    if (!selectedProject) {

        toast(
            "Choose a valid face.json first"
        );

        return;
    }


    const projectFaces =
        selectedProject.faces;


    if (
        !projectFaces ||
        typeof projectFaces !==
        "object"
    ) {

        toast(
            "No faces found in project"
        );

        return;
    }


    try {

        /*
        Expected Supabase table:

        faces

        id
        name
        description
        data
        */


        const rows = [];


        for (
            const name of
            Object.keys(projectFaces)
        ) {

            rows.push({

                name: name,

                description:
                    "Uploaded Protogen face",

                data:
                    projectFaces[name]
            });
        }


        const response =
            await fetch(
                SUPABASE_REST +
                "/faces",
                {
                    method: "POST",

                    headers: {
                        ...SUPABASE_HEADERS,

                        "Prefer":
                            "return=minimal"
                    },

                    body:
                        JSON.stringify(
                            rows
                        )
                }
            );


        if (!response.ok) {

            throw new Error(
                await response.text()
            );
        }


        toast(
            "Project uploaded!"
        );


        closeUpload();

        await loadFaces();

    } catch (error) {

        console.error(
            error
        );

        toast(
            "Upload failed"
        );
    }
}


// ============================================================
// SETTINGS
// ============================================================

function setupSettings() {


    $("idle-time")
        .addEventListener(
            "input",
            event => {

                const value =
                    event.target.value;

                $("idle-value")
                    .textContent =
                    value +
                    " seconds";
            }
        );


    $("bored-time")
        .addEventListener(
            "input",
            event => {

                const value =
                    event.target.value;

                $("bored-value")
                    .textContent =
                    value +
                    " seconds";
            }
        );


    $("brightness")
        .addEventListener(
            "input",
            event => {

                const value =
                    event.target.value;

                $("brightness-value")
                    .textContent =
                    value +
                    "%";

                /*
                Future:
                send brightness
                to ESP32.
                */
            }
        );


    $("animation-speed")
        .addEventListener(
            "input",
            event => {

                const value =
                    event.target.value;

                $("speed-value")
                    .textContent =
                    value +
                    "%";
            }
        );


    $("blink-sensitivity")
        .addEventListener(
            "input",
            event => {

                const value =
                    event.target.value;

                $("blink-value")
                    .textContent =
                    value +
                    "%";
            }
        );


    $("mouth-sensitivity")
        .addEventListener(
            "input",
            event => {

                const value =
                    event.target.value;

                $("mouth-value")
                    .textContent =
                    value +
                    "%";
            }
        );


    $("default-face")
        .addEventListener(
            "change",
            event => {

                localStorage.setItem(
                    "defaultFace",
                    event.target.value
                );
            }
        );
}


// ============================================================
// SIMULATED CONNECTION
// ============================================================
//
// This lets us test the UI BEFORE
// you have the ESP32.
//
// Later this gets replaced with
// the real Bluetooth connection.
//
// ============================================================

function demoConnect() {

    connected =
        true;

    viewingMode =
        false;

    setStatus(
        "connected"
    );

    $("protogen-name-small")
        .textContent =
        protogenName;

    showOnly(
        "control-panel"
    );

    loadProtogenName();

    toast(
        "Demo Protogen connected"
    );
}


// ============================================================
// REAL CONNECTION PLACEHOLDER
// ============================================================

async function connectProtogen() {

    /*
    When you get the ESP32 we'll put
    the actual Bluetooth connection
    here.

    Browser Bluetooth will eventually
    communicate with the ESP32.

    Example architecture:

        Website
           ↓
       Bluetooth
           ↓
        ESP32
           ↓
        LEDs

    */


    /*
    For now we use demo mode.
    */

    demoConnect();
}


// ============================================================
// DISCONNECT
// ============================================================

function disconnectProtogen() {

    connected =
        false;

    viewingMode =
        false;

    setStatus(
        "not-connected"
    );

    $("protogen-name-small")
        .textContent =
        "No Protogen connected";

    showOnly(
        "not-connected"
    );

    toast(
        "Protogen disconnected"
    );
}


// ============================================================
// BUTTONS
// ============================================================

$("view-faces-button")
    .addEventListener(
        "click",
        async () => {

            viewingMode =
                true;

            setStatus(
                "viewing"
            );

            showOnly(
                "viewing-mode"
            );

            await loadFaces();
        }
    );


$("back-from-library")
    .addEventListener(
        "click",
        () => {

            viewingMode =
                false;

            setStatus(
                "not-connected"
            );

            showOnly(
                "not-connected"
            );
        }
    );


$("back-to-faces")
    .addEventListener(
        "click",
        () => {

            showOnly(
                "viewing-mode"
            );

            setStatus(
                "viewing"
            );
        }
    );


$("face-search")
    .addEventListener(
        "input",
        event => {

            renderFaceList(
                event.target.value
            );
        }
    );


$("manual-search")
    .addEventListener(
        "input",
        event => {

            renderManualList(
                event.target.value
            );
        }
    );


$("upload-project-button")
    .addEventListener(
        "click",
        openUpload
    );


$("close-upload")
    .addEventListener(
        "click",
        closeUpload
    );


$("unlock-upload")
    .addEventListener(
        "click",
        unlockUpload
    );


$("upload-cloud")
    .addEventListener(
        "click",
        uploadProject
    );


$("camera-mode")
    .addEventListener(
        "click",
        () => {

            setControlMode(
                "camera"
            );
        }
    );


$("manual-mode")
    .addEventListener(
        "click",
        () => {

            setControlMode(
                "manual"
            );
        }
    );


$("save-name")
    .addEventListener(
        "click",
        saveProtogenName
    );


$("disconnect-button")
    .addEventListener(
        "click",
        disconnectProtogen
    );


$("test-boot")
    .addEventListener(
        "click",
        () => {

            if (!connected) {

                toast(
                    "Connect Protogen first"
                );

                return;
            }

            /*
            Future ESP32 command:

            send({
                type: "boot"
            });

            */

            toast(
                "Boot animation requested"
            );
        }
    );


// ============================================================
// INITIALIZE
// ============================================================

async function init() {

    loadProtogenName();

    setupSettings();

    setStatus(
        "not-connected"
    );

    showOnly(
        "not-connected"
    );

    /*
    Don't automatically load the entire
    cloud library until the user presses
    View Faces.
    */

    console.log(
        "Protogen Control ready."
    );
}


init();