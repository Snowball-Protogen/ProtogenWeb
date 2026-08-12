"use strict";

/*
============================================================
PROTOGEN CONTROL WEBSITE
============================================================

Uses the same project structure as the Protogen editor:

project
  └── faces
       └── Face Name
            └── animations
                 └── Animation Name
                      ├── fps
                      ├── loop
                      └── frames

Every frame is:

32 rows
×
64 pixels
×
RGB [R,G,B]

LEFT = original

RIGHT = horizontally mirrored

============================================================
*/


// ============================================================
// STATE
// ============================================================

let project = {
    version: 2,
    faces: {}
};

let selectedFaceName = null;

let selectedAnimationName = null;

let selectedFrameIndex = 0;

let selectedFace = null;

let connected = false;

let controlMode = "camera";

let zoom = 8;

let protogenName =
    localStorage.getItem(
        "protogenName"
    ) ||
    "My Protogen";

let projectFile = null;


// ============================================================
// SHORTCUT
// ============================================================

function $(id) {
    return document.getElementById(id);
}


// ============================================================
// TOAST
// ============================================================

let toastTimer = null;

function toast(message) {

    const element =
        $("toast");

    element.textContent =
        message;

    element.classList.add(
        "show"
    );

    clearTimeout(
        toastTimer
    );

    toastTimer =
        setTimeout(
            () => {

                element.classList.remove(
                    "show"
                );

            },
            2500
        );
}


// ============================================================
// STATUS
// ============================================================

function setStatus(
    state
) {

    const dot =
        $("status-dot");

    const text =
        $("status-text");

    dot.className =
        "status-dot";

    if (
        state === "connected"
    ) {

        dot.classList.add(
            "green"
        );

        text.textContent =
            "CONNECTED";

    } else if (
        state === "viewing"
    ) {

        dot.classList.add(
            "orange"
        );

        text.textContent =
            "VIEWING MODE";

    } else {

        dot.classList.add(
            "red"
        );

        text.textContent =
            "NOT CONNECTED";
    }
}


// ============================================================
// SCREEN NAVIGATION
// ============================================================

function showScreen(
    id
) {

    const screens = [

        "not-connected",
        "viewing-screen",
        "preview-screen",
        "control-screen"

    ];

    for (
        const screen of screens
    ) {

        $(screen)
            .classList.add(
                "hidden"
            );
    }

    $(id)
        .classList.remove(
            "hidden"
        );
}


// ============================================================
// FACE NAMES
// ============================================================

function getFaceNames() {

    if (
        !project ||
        !project.faces ||
        typeof project.faces !==
        "object"
    ) {

        return [];
    }

    return Object.keys(
        project.faces
    );
}


// ============================================================
// GET FACE
// ============================================================

function getFace(
    name
) {

    if (
        !project.faces
    ) {

        return null;
    }

    return project.faces[name] ||
        null;
}


// ============================================================
// GET ANIMATIONS
// ============================================================

function getAnimations(
    face
) {

    if (
        !face ||
        !face.animations ||
        typeof face.animations !==
        "object"
    ) {

        return [];
    }

    return Object.keys(
        face.animations
    );
}


// ============================================================
// CURRENT ANIMATION
// ============================================================

function getCurrentAnimation() {

    if (
        !selectedFace
    ) {

        return null;
    }

    if (
        !selectedFace.animations
    ) {

        return null;
    }

    return selectedFace
        .animations[
            selectedAnimationName
        ] || null;
}


// ============================================================
// CURRENT FRAME
// ============================================================

function getCurrentFrame() {

    const animation =
        getCurrentAnimation();

    if (
        !animation ||
        !Array.isArray(
            animation.frames
        ) ||
        animation.frames.length === 0
    ) {

        return blankFrame();
    }

    const index =
        Math.max(
            0,
            Math.min(
                selectedFrameIndex,
                animation.frames.length - 1
            )
        );

    return animation.frames[index];
}


// ============================================================
// BLANK FRAME
// ============================================================

function blankFrame() {

    const frame = [];

    for (
        let y = 0;
        y < 32;
        y++
    ) {

        const row = [];

        for (
            let x = 0;
            x < 64;
            x++
        ) {

            row.push(
                [0, 0, 0]
            );
        }

        frame.push(
            row
        );
    }

    return frame;
}


// ============================================================
// NORMALIZE FRAME
// ============================================================

function normalizeFrame(
    frame
) {

    const output =
        blankFrame();

    if (
        !Array.isArray(frame)
    ) {

        return output;
    }


    const height =
        Math.min(
            32,
            frame.length
        );


    for (
        let y = 0;
        y < height;
        y++
    ) {

        if (
            !Array.isArray(
                frame[y]
            )
        ) {

            continue;
        }


        const width =
            Math.min(
                64,
                frame[y].length
            );


        for (
            let x = 0;
            x < width;
            x++
        ) {

            const pixel =
                frame[y][x];


            if (
                !Array.isArray(
                    pixel
                ) ||
                pixel.length < 3
            ) {

                continue;
            }


            output[y][x] = [

                clampColor(
                    pixel[0]
                ),

                clampColor(
                    pixel[1]
                ),

                clampColor(
                    pixel[2]
                )

            ];
        }
    }

    return output;
}


// ============================================================
// COLOR
// ============================================================

function clampColor(
    value
) {

    const number =
        Number(value);

    if (
        !Number.isFinite(
            number
        )
    ) {

        return 0;
    }

    return Math.max(
        0,
        Math.min(
            255,
            Math.round(number)
        )
    );
}


// ============================================================
// DRAW PIXELS
// ============================================================

function drawPanel(
    canvas,
    frame,
    mirrored
) {

    const ctx =
        canvas.getContext(
            "2d"
        );


    const width =
        canvas.width;

    const height =
        canvas.height;


    ctx.fillStyle =
        "#000000";

    ctx.fillRect(
        0,
        0,
        width,
        height
    );


    const pixels =
        normalizeFrame(
            frame
        );


    /*
    Make each LED pixel large enough
    to clearly look like an actual
    pixel display.
    */

    const pixelWidth =
        width / 64;

    const pixelHeight =
        height / 32;


    for (
        let y = 0;
        y < 32;
        y++
    ) {

        for (
            let x = 0;
            x < 64;
            x++
        ) {

            const sourceX =
                mirrored
                    ? 63 - x
                    : x;


            const pixel =
                pixels[y][sourceX];


            const r =
                pixel[0];

            const g =
                pixel[1];

            const b =
                pixel[2];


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

                x * pixelWidth,

                y * pixelHeight,

                Math.ceil(
                    pixelWidth
                ),

                Math.ceil(
                    pixelHeight
                )

            );
        }
    }


    /*
    Grid lines make it visually
    similar to the actual editor.
    */

    ctx.strokeStyle =
        "rgba(38,38,38,0.35)";

    ctx.lineWidth = 1;


    for (
        let x = 0;
        x <= 64;
        x++
    ) {

        const px =
            x * pixelWidth;

        ctx.beginPath();

        ctx.moveTo(
            px,
            0
        );

        ctx.lineTo(
            px,
            height
        );

        ctx.stroke();
    }


    for (
        let y = 0;
        y <= 32;
        y++
    ) {

        const py =
            y * pixelHeight;

        ctx.beginPath();

        ctx.moveTo(
            0,
            py
        );

        ctx.lineTo(
            width,
            py
        );

        ctx.stroke();
    }
}


// ============================================================
// DRAW SELECTED PREVIEW
// ============================================================

function drawSelectedPreview() {

    if (
        !selectedFace
    ) {

        return;
    }


    const frame =
        getCurrentFrame();


    drawPanel(
        $("left-canvas"),
        frame,
        false
    );


    drawPanel(
        $("right-canvas"),
        frame,
        true
    );


    updateMiniPreview(
        frame
    );
}


// ============================================================
// MINI PREVIEW
// ============================================================

function updateMiniPreview(
    frame
) {

    const container =
        $("current-mini");

    container.innerHTML =
        "";


    const canvas =
        document.createElement(
            "canvas"
        );


    canvas.width =
        320;

    canvas.height =
        160;


    drawPanel(
        canvas,
        frame,
        false
    );


    container.appendChild(
        canvas
    );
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


    const names =
        getFaceNames();


    const query =
        filter
            .trim()
            .toLowerCase();


    const filtered =
        names.filter(
            name =>
                name
                    .toLowerCase()
                    .includes(query)
        );


    $("face-count")
        .textContent =
        filtered.length;


    if (
        filtered.length === 0
    ) {

        const empty =
            document.createElement(
                "div"
            );

        empty.className =
            "loading";

        empty.textContent =
            names.length === 0
                ? "No faces in cloud."
                : "No matching faces.";

        container.appendChild(
            empty
        );

        return;
    }


    filtered.forEach(
        (name, index) => {

            const button =
                document.createElement(
                    "button"
                );


            button.className =
                "face-item";


            if (
                name ===
                selectedFaceName
            ) {

                button.classList.add(
                    "selected"
                );
            }


            const number =
                document.createElement(
                    "span"
                );

            number.className =
                "face-index";

            number.textContent =
                String(
                    index + 1
                ).padStart(
                    2,
                    "0"
                );


            const label =
                document.createElement(
                    "span"
                );

            label.textContent =
                name;


            button.appendChild(
                number
            );

            button.appendChild(
                label
            );


            button.addEventListener(
                "click",
                () => {

                    selectFace(
                        name
                    );

                }
            );


            container.appendChild(
                button
            );
        }
    );
}


// ============================================================
// SELECT FACE
// ============================================================

function selectFace(
    name
) {

    selectedFaceName =
        name;

    selectedFace =
        getFace(
            name
        );


    if (
        !selectedFace
    ) {

        return;
    }


    const animations =
        getAnimations(
            selectedFace
        );


    /*
    Prefer Idle if it exists.
    */

    const idle =
        animations.find(
            animation =>
                animation
                    .toLowerCase() ===
                "idle"
        );


    selectedAnimationName =
        idle ||
        animations[0] ||
        null;


    selectedFrameIndex =
        0;


    $("selected-face-name")
        .textContent =
        name;


    $("selected-animation-name")
        .textContent =
        "Animation: " +
        (
            selectedAnimationName ||
            "None"
        );


    renderFaceList(
        $("face-search").value
    );


    renderAnimations();

    drawSelectedPreview();


    showScreen(
        "preview-screen"
    );


    if (
        connected
    ) {

        setStatus(
            "connected"
        );

    } else {

        setStatus(
            "viewing"
        );
    }
}


// ============================================================
// RENDER ANIMATIONS
// ============================================================

function renderAnimations() {

    const container =
        $("animation-list");

    container.innerHTML =
        "";


    if (
        !selectedFace
    ) {

        return;
    }


    const animations =
        getAnimations(
            selectedFace
        );


    animations.forEach(
        name => {

            const button =
                document.createElement(
                    "button"
                );


            button.className =
                "animation-button";


            if (
                name ===
                selectedAnimationName
            ) {

                button.classList.add(
                    "active"
                );
            }


            const animation =
                selectedFace
                    .animations[
                        name
                    ];


            const frameCount =
                Array.isArray(
                    animation.frames
                )
                    ? animation.frames.length
                    : 0;


            button.textContent =
                name +
                " [" +
                frameCount +
                "]";


            button.addEventListener(
                "click",
                () => {

                    selectedAnimationName =
                        name;

                    selectedFrameIndex =
                        0;

                    $("selected-animation-name")
                        .textContent =
                        "Animation: " +
                        name;

                    renderAnimations();

                    drawSelectedPreview();
                }
            );


            container.appendChild(
                button
            );
        }
    );
}


// ============================================================
// MANUAL LIST
// ============================================================

function renderManualList() {

    const container =
        $("manual-list");

    container.innerHTML =
        "";


    for (
        const name of
        getFaceNames()
    ) {

        const button =
            document.createElement(
                "button"
            );


        button.className =
            "manual-face";


        button.textContent =
            name;


        button.addEventListener(
            "click",
            () => {

                sendFaceToESP(
                    name
                );
            }
        );


        container.appendChild(
            button
        );
    }
}


// ============================================================
// SEND FACE
// ============================================================

function sendFaceToESP(
    name
) {

    if (
        !connected
    ) {

        toast(
            "Protogen is not connected."
        );

        return;
    }


    const face =
        getFace(
            name
        );


    if (
        !face
    ) {

        return;
    }


    const animations =
        getAnimations(
            face
        );


    const idle =
        animations.find(
            animation =>
                animation
                    .toLowerCase() ===
                "idle"
        );


    /*
    Select the face locally.
    */

    selectedFaceName =
        name;

    selectedFace =
        face;

    selectedAnimationName =
        idle ||
        animations[0] ||
        null;

    selectedFrameIndex =
        0;


    $("current-face")
        .textContent =
        name
            .toUpperCase();


    $("control-name")
        .textContent =
        protogenName
            .toUpperCase();


    renderFaceList();

    renderAnimations();

    drawSelectedPreview();


    /*
    ========================================================
    ESP32 CONNECTION WILL GO HERE
    ========================================================

    Eventually this sends something like:

    {
        type: "face",
        face: name,
        animation: selectedAnimationName
    }

    over Bluetooth.

    ========================================================
    */


    toast(
        "Sent " +
        name +
        " to Protogen"
    );
}


// ============================================================
// LOAD CLOUD PROJECT
// ============================================================

async function loadCloudProject() {

    try {

        if (
            !SUPABASE_URL ||
            !SUPABASE_KEY ||
            SUPABASE_KEY.includes(
                "PUT_YOUR"
            )
        ) {

            throw new Error(
                "Supabase key is not configured."
            );
        }


        const url =
            SUPABASE_URL +
            "/rest/v1/" +
            encodeURIComponent(
                SUPABASE_TABLE
            ) +
            "?select=*";


        const response =
            await fetch(
                url,
                {
                    headers: {
                        "apikey":
                            SUPABASE_KEY,

                        "Authorization":
                            "Bearer " +
                            SUPABASE_KEY
                    }
                }
            );


        if (
            !response.ok
        ) {

            throw new Error(
                await response.text()
            );
        }


        const rows =
            await response.json();


        /*
        Support several common storage
        layouts without changing the
        project structure.

        A row may contain:

        data = entire project

        OR

        project = entire project

        OR

        face / face_data = one face
        */


        let foundProject =
            null;


        for (
            const row of
            rows
        ) {

            const possible =
                parseProjectValue(
                    row.data
                ) ||
                parseProjectValue(
                    row.project
                ) ||
                parseProjectValue(
                    row.json
                );


            if (
                possible &&
                possible.faces
            ) {

                foundProject =
                    possible;

                break;
            }
        }


        if (
            foundProject
        ) {

            project =
                foundProject;

        } else {

            /*
            If every row is a face,
            combine them.
            */

            const combined =
                {};

            for (
                const row of
                rows
            ) {

                const name =
                    row.name ||
                    row.face_name ||
                    row.face;

                const data =
                    parseProjectValue(
                        row.data
                    ) ||
                    parseProjectValue(
                        row.face_data
                    ) ||
                    parseProjectValue(
                        row.project
                    );


                if (
                    name &&
                    data
                ) {

                    if (
                        data.animations
                    ) {

                        combined[name] =
                            data;

                    } else if (
                        data.faces &&
                        data.faces[name]
                    ) {

                        combined[name] =
                            data.faces[name];
                    }
                }
            }


            if (
                Object.keys(
                    combined
                ).length
            ) {

                project = {

                    version: 2,

                    faces:
                        combined

                };

            } else {

                throw new Error(
                    "Cloud data was found, but no compatible faces were found."
                );
            }
        }


        const names =
            getFaceNames();


        if (
            names.length
        ) {

            selectFace(
                names[0]
            );

        }


        renderFaceList();

        renderManualList();


        toast(
            names.length +
            " faces loaded from cloud"
        );


    } catch (error) {

        console.error(
            "Cloud error:",
            error
        );


        project = {

            version: 2,

            faces: {}

        };


        renderFaceList();

        renderManualList();


        toast(
            "Cloud load failed — check config.js"
        );
    }
}


// ============================================================
// PARSE PROJECT VALUE
// ============================================================

function parseProjectValue(
    value
) {

    if (
        !value
    ) {

        return null;
    }


    if (
        typeof value ===
        "object"
    ) {

        return value;
    }


    if (
        typeof value !==
        "string"
    ) {

        return null;
    }


    try {

        return JSON.parse(
            value
        );

    } catch {

        return null;
    }
}


// ============================================================
// UPLOAD MODAL
// ============================================================

function openUpload() {

    $("upload-modal")
        .classList.remove(
            "hidden"
        );

    $("pin-input")
        .value =
        "";

    $("modal-message")
        .textContent =
        "";

    $("upload-area")
        .classList.add(
            "hidden"
        );
}


function closeUpload() {

    $("upload-modal")
        .classList.add(
            "hidden"
        );
}


// ============================================================
// PIN
// ============================================================

function unlockUpload() {

    const pin =
        $("pin-input")
            .value;


    if (
        pin === "1010"
    ) {

        $("upload-area")
            .classList.remove(
                "hidden"
            );

        $("modal-message")
            .textContent =
            "Unlocked.";

    } else {

        $("modal-message")
            .textContent =
            "Incorrect passcode.";

        $("upload-area")
            .classList.add(
                "hidden"
            );
    }
}


// ============================================================
// PROJECT FILE
// ============================================================

$("project-file")
    .addEventListener(
        "change",
        async event => {

            const file =
                event.target
                    .files[0];


            if (
                !file
            ) {

                projectFile =
                    null;

                return;
            }


            try {

                const text =
                    await file.text();


                const data =
                    JSON.parse(
                        text
                    );


                if (
                    !data.faces
                ) {

                    throw new Error(
                        "No faces object."
                    );
                }


                projectFile =
                    data;


                const count =
                    Object.keys(
                        data.faces
                    ).length;


                $("upload-info")
                    .textContent =
                    file.name +
                    " — " +
                    count +
                    " faces found.";


            } catch (
                error
            ) {

                projectFile =
                    null;


                $("upload-info")
                    .textContent =
                    "Invalid Protogen project.";
            }
        }
    );


// ============================================================
// UPLOAD PROJECT
// ============================================================

async function uploadProject() {

    if (
        !projectFile
    ) {

        toast(
            "Select a valid face.json first."
        );

        return;
    }


    try {

        /*
        This assumes your Supabase table
        can store the complete project
        in a JSON/JSONB column called data.

        If your existing cloud table uses
        a different schema, this section is
        the only part that needs adapting.
        */


        const response =
            await fetch(

                SUPABASE_URL +
                "/rest/v1/" +
                SUPABASE_TABLE,

                {

                    method:
                        "POST",

                    headers: {

                        "apikey":
                            SUPABASE_KEY,

                        "Authorization":
                            "Bearer " +
                            SUPABASE_KEY,

                        "Content-Type":
                            "application/json",

                        "Prefer":
                            "return=minimal"
                    },


                    body:
                        JSON.stringify({

                            name:
                                "face.json",

                            data:
                                projectFile

                        })
                }
            );


        if (
            !response.ok
        ) {

            throw new Error(
                await response.text()
            );
        }


        toast(
            "Project uploaded to cloud."
        );


        closeUpload();


        await loadCloudProject();


    } catch (
        error
    ) {

        console.error(
            error
        );


        $("modal-message")
            .textContent =
            "Upload failed: " +
            error.message;
    }
}


// ============================================================
// CONTROL MODE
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
        mode === "manual"
    ) {

        $("manual-section")
            .classList.remove(
                "hidden"
            );

        renderManualList();

    } else {

        $("manual-section")
            .classList.add(
                "hidden"
            );
    }


    /*
    Future ESP32 command:

        setMode("camera")

    or:

        setMode("manual")

    */


    toast(
        mode === "camera"
            ? "Camera Expressions"
            : "Manual Select"
    );
}


// ============================================================
// PROTOGEN NAME
// ============================================================

function loadProtogenName() {

    $("name-input")
        .value =
        protogenName;


    $("device-name")
        .textContent =
        connected
            ? protogenName
                .toUpperCase()
            : "NO PROTOGEN CONNECTED";


    $("control-name")
        .textContent =
        protogenName
            .toUpperCase();
}


function saveProtogenName() {

    const value =
        $("name-input")
            .value
            .trim();


    if (
        value
    ) {

        protogenName =
            value;


        localStorage.setItem(
            "protogenName",
            protogenName
        );
    }


    loadProtogenName();


    /*
    Future:

    send name to ESP32
    */


    toast(
        "Protogen name saved."
    );
}


// ============================================================
// DEMO CONNECTION
// ============================================================

function demoConnect() {

    connected =
        true;


    setStatus(
        "connected"
    );


    loadProtogenName();


    showScreen(
        "control-screen"
    );


    if (
        selectedFaceName
    ) {

        $("current-face")
            .textContent =
            selectedFaceName
                .toUpperCase();

    }


    toast(
        "Test Protogen connected."
    );
}


// ============================================================
// DISCONNECT
// ============================================================

function disconnect() {

    connected =
        false;


    setStatus(
        "not-connected"
    );


    loadProtogenName();


    showScreen(
        "not-connected"
    );


    toast(
        "Protogen disconnected."
    );
}


// ============================================================
// RANGE LABELS
// ============================================================

$("idle-time")
    .addEventListener(
        "input",
        event => {

            $("idle-value")
                .textContent =
                event.target.value +
                "s";
        }
    );


$("bored-time")
    .addEventListener(
        "input",
        event => {

            $("bored-value")
                .textContent =
                event.target.value +
                "s";
        }
    );


$("brightness")
    .addEventListener(
        "input",
        event => {

            $("brightness-value")
                .textContent =
                event.target.value +
                "%";
        }
    );


$("speed")
    .addEventListener(
        "input",
        event => {

            $("speed-value")
                .textContent =
                event.target.value +
                "%";
        }
    );


// ============================================================
// EVENT HANDLERS
// ============================================================

$("face-search")
    .addEventListener(
        "input",
        event => {

            renderFaceList(
                event.target.value
            );
        }
    );


$("view-faces-main")
    .addEventListener(
        "click",
        () => {

            showScreen(
                "viewing-screen"
            );

            setStatus(
                "viewing"
            );
        }
    );


$("view-mode-btn")
    .addEventListener(
        "click",
        () => {

            showScreen(
                "viewing-screen"
            );

            setStatus(
                "viewing"
            );
        }
    );


$("back-btn")
    .addEventListener(
        "click",
        () => {

            showScreen(
                "viewing-screen"
            );

            setStatus(
                connected
                    ? "connected"
                    : "viewing"
            );
        }
    );


$("send-face-btn")
    .addEventListener(
        "click",
        () => {

            if (
                selectedFaceName
            ) {

                sendFaceToESP(
                    selectedFaceName
                );
            }
        }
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


$("demo-connect")
    .addEventListener(
        "click",
        demoConnect
    );


$("disconnect-btn")
    .addEventListener(
        "click",
        disconnect
    );


$("upload-btn")
    .addEventListener(
        "click",
        openUpload
    );


$("close-modal")
    .addEventListener(
        "click",
        closeUpload
    );


$("unlock-btn")
    .addEventListener(
        "click",
        unlockUpload
    );


$("cloud-upload-btn")
    .addEventListener(
        "click",
        uploadProject
    );


$("save-name")
    .addEventListener(
        "click",
        saveProtogenName
    );


// ============================================================
// INITIALIZE
// ============================================================

async function init() {

    loadProtogenName();

    setStatus(
        "not-connected"
    );


    /*
    Load cloud faces immediately so
    the sidebar is populated as soon
    as the site opens.
    */

    await loadCloudProject();


    /*
    Default page.
    */

    showScreen(
        "not-connected"
    );
}


init();